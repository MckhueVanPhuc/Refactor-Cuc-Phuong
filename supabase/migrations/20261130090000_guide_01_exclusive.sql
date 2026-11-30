-- CHG-GUIDE-2026-11-30-02 (spec-M03 v3.9): GUIDE_CO_HUONG_DAN_VIEN là "Bắt buộc có hướng dẫn viên" (cung đường nguy hiểm), loại
-- trừ GUIDE_TU_THAM_QUAN; xuất bản cần đúng một giá trị. Lô database 2 (chủ dự án 2026-11-30).
-- Hai hàm dưới trích nguyên văn bản mới nhất (ghi ở dòng "-- từ"), chỉ sửa nhãn và kiểm guideTags. Không chuyển dữ liệu:
-- tuyến đang mang cả hai do cán bộ chọn lại trong trang quản trị (brief D2). Lưu nháp vẫn nhận cả hai để cán bộ sửa dần.

-- từ 20261128090000_rec_01_guide_tags_group_di_theo_doan.sql
create or replace function app.display_name(p_kind text, p_code text) returns text
language sql immutable parallel safe
set search_path = ''
as $$
  select d.name from (values
    ('difficulty', 'NHE', 'Nhẹ'),
    ('difficulty', 'TRUNG_BINH', 'Trung bình'),
    ('difficulty', 'KHO', 'Khó'),
    ('groupTag', 'GROUP_CA_NHAN_NGUOI_LON', 'Cá nhân/người lớn'),
    ('groupTag', 'GROUP_GIA_DINH_CO_TRE', 'Gia đình có trẻ nhỏ'),
    ('groupTag', 'GROUP_DI_THEO_DOAN', 'Đi theo đoàn'),
    ('experienceTag', 'INTEREST_THIEN_NHIEN_CHUP_ANH', 'Thiên nhiên, chụp ảnh'),
    ('experienceTag', 'INTEREST_TIM_HIEU', 'Tìm hiểu'),
    ('experienceTag', 'INTEREST_KHAM_PHA', 'Khám phá'),
    ('guideTag', 'GUIDE_CO_HUONG_DAN_VIEN', 'Bắt buộc có hướng dẫn viên'),
    ('guideTag', 'GUIDE_TU_THAM_QUAN', 'Tự tham quan được'),
    ('connectivityMode', 'OFFLINE_REQUIRED', 'Cần tải trước'),
    ('connectivityMode', 'ONLINE_AVAILABLE', 'Dùng được khi có mạng'),
    ('routeStatus', 'NHAP', 'Nháp'),
    ('routeStatus', 'HOAT_DONG', 'Đang hoạt động'),
    ('routeStatus', 'TAM_DONG', 'Tạm đóng'),
    ('routeStatus', 'LUU_TRU', 'Đã lưu trữ'),
    ('checkpointStatus', 'NHAP', 'Nháp'),
    ('checkpointStatus', 'HOAT_DONG', 'Đang hoạt động'),
    ('checkpointStatus', 'TAM_DONG', 'Tạm đóng'),
    ('checkpointStatus', 'LUU_TRU', 'Đã lưu trữ'),
    ('qrStatus', 'NHAP', 'Nháp'),
    ('qrStatus', 'HOAT_DONG', 'Đang hoạt động'),
    ('qrStatus', 'THU_HOI', 'Đã thu hồi'),
    ('revisionStatus', 'NHAP', 'Bản nháp'),
    ('revisionStatus', 'PHAT_HANH', 'Đã xuất bản'),
    ('revisionStatus', 'LUU_TRU', 'Bản cũ'),
    ('revisionStatus', 'DA_BO', 'Đã bỏ'),
    ('role', 'REVIEWER', 'Quản lý'),
    ('role', 'CONTENT_STAFF', 'Nhân viên nội dung'),
    ('accountStatus', 'INVITATION_PENDING', 'Chờ nhận lời mời'),
    ('accountStatus', 'ACTIVE', 'Đang hoạt động'),
    ('accountStatus', 'DEACTIVATED', 'Đã khóa'),
    ('closureSource', 'MANUAL', 'Đóng thủ công'),
    ('closureSource', 'AUTO_NO_ACTIVE_CHECKPOINT', 'Tự đóng vì không còn điểm dừng hoạt động')
  ) as d(kind, code, name)
  where d.kind = p_kind and d.code = p_code
$$;

-- từ 20261128090000_rec_01_guide_tags_group_di_theo_doan.sql
create or replace function app.route_publish_issues(p_id text, p_content jsonb) returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_issues jsonb;
  v_key text;
  v_item record;
begin
  -- step 1 "Thẻ tuyến"
  v_issues := app.check_required('ROUTE', p_id, 'thumbnailMediaId', p_content -> 'thumbnailMediaId')
    || app.check_required_bilingual('ROUTE', p_id, 'name', p_content -> 'name')
    || app.check_required_bilingual('ROUTE', p_id, 'shortDescription', p_content -> 'shortDescription')
    || app.check_required('ROUTE', p_id, 'distanceKm', p_content -> 'distanceKm')
    || app.check_required('ROUTE', p_id, 'durationMin', p_content -> 'durationMin')
    || app.check_required('ROUTE', p_id, 'difficulty', p_content -> 'difficulty')
    -- step 2 "Chi tiết"
    || app.check_required_bilingual('ROUTE', p_id, 'description', p_content -> 'description')
    || app.check_required_bilingual('ROUTE', p_id, 'startingPoint', p_content -> 'startingPoint');
  foreach v_key in array array['participationRequirements', 'preparation', 'bestTime', 'safetyWarning'] loop
    v_issues := v_issues || app.check_bilingual('ROUTE', p_id, v_key, p_content -> v_key);
  end loop;
  if not app.has_text(p_content -> 'safetyWarning') and (p_content ->> 'noSafetyWarningConfirmed')::boolean is not true then
    v_issues := v_issues || jsonb_build_array(app.issue('BLOCKS_PUBLISH', 'ROUTE', p_id, 'safetyWarning.vi', 'MSG-SAFETY-CONFIRM'));
  end if;
  for v_item in select g, n - 1 as i from jsonb_array_elements(coalesce(p_content -> 'galleryItems', '[]')) with ordinality x(g, n) loop
    v_issues := v_issues || app.check_bilingual('ROUTE', p_id, 'galleryCaption', v_item.g -> 'caption', 'galleryCaption.' || v_item.i);
  end loop;
  v_issues := v_issues || app.check_bilingual('ROUTE', p_id, 'routeMapCaption', p_content -> 'routeMapCaption');
  for v_item in select h, n - 1 as i from jsonb_array_elements(coalesce(p_content -> 'highlights', '[]')) with ordinality x(h, n) loop
    v_issues := v_issues || app.check_bilingual('ROUTE', p_id, 'highlights', v_item.h, 'highlights.' || v_item.i);
  end loop;
  for v_item in select * from app.route_images(p_content) i loop
    if not coalesce((select m.usage_rights_confirmed from app.media m where m.media_id::text = v_item.media_id), false) then
      v_issues := v_issues || jsonb_build_array(app.issue('BLOCKS_PUBLISH', 'ROUTE', p_id, v_item.field_key,
        'MSG-RIGHTS-NOT-CONFIRMED', jsonb_build_object('tên tệp', v_item.label)));
    end if;
  end loop;
  -- step 3 "Nhãn"
  v_issues := v_issues
    || app.check_required('ROUTE', p_id, 'groupTags', p_content -> 'groupTags')
    || app.check_required('ROUTE', p_id, 'experienceTags', p_content -> 'experienceTags')
    -- spec-M03 v3.9 (CHG-GUIDE-2026-11-30-02): đúng một giá trị; mang cả hai (dữ liệu migration v3.8) coi như chưa chọn
    || app.check_required('ROUTE', p_id, 'guideTags',
         case when jsonb_typeof(p_content -> 'guideTags') = 'array' and jsonb_array_length(p_content -> 'guideTags') = 1
              then p_content -> 'guideTags' end);
  -- step 4: at least one active checkpoint (BR-M03-T04)
  if not exists (select 1 from jsonb_array_elements(coalesce(p_content -> 'checkpointList', '[]')) c
                 join app.checkpoints k on k.checkpoint_id = c ->> 'checkpointId' and k.status = 'HOAT_DONG') then
    v_issues := v_issues || jsonb_build_array(app.issue('BLOCKS_PUBLISH', 'ROUTE', p_id, 'checkpointList', 'MSG-NO-ACTIVE-CHECKPOINT'));
  end if;
  return v_issues;
end;
$$;
