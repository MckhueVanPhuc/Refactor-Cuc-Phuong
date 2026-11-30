-- pgTAP — CHG-GUIDE-2026-11-30-02 (spec-M03 v3.9): "Bắt buộc có hướng dẫn viên" loại trừ "Tự tham quan được";
-- xuất bản cần đúng một giá trị guideTags; lưu nháp vẫn nhận cả hai (dữ liệu sau migration v3.8, cán bộ chọn lại).
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

create function pg_temp.guide_gap(p_content jsonb) returns boolean language sql as $$
  select exists (select 1 from jsonb_array_elements(app.route_publish_issues('RtTest0000000001', p_content)) i
                 where i ->> 'targetFieldKey' = 'guideTags' and i ->> 'messageKey' = 'MSG-MISSING-FIELD') $$;

select ok(pg_temp.guide_gap('{"guideTags": ["GUIDE_CO_HUONG_DAN_VIEN", "GUIDE_TU_THAM_QUAN"]}'), 'publish: both values block publication');
select ok(not pg_temp.guide_gap('{"guideTags": ["GUIDE_CO_HUONG_DAN_VIEN"]}'), 'publish: mandatory guide alone is fine');
select ok(not pg_temp.guide_gap('{"guideTags": ["GUIDE_TU_THAM_QUAN"]}'), 'publish: self-guided alone is fine');
select is(app.revision_content_problems('ROUTE', '{"noSafetyWarningConfirmed": false, "offlineRouteMapRequired": false, "guideTags": ["GUIDE_CO_HUONG_DAN_VIEN", "GUIDE_TU_THAM_QUAN"]}'::jsonb),
  '{}', 'draft content may still carry both values');
select is(app.display_name('guideTag', 'GUIDE_CO_HUONG_DAN_VIEN'), 'Bắt buộc có hướng dẫn viên', 'staff label (spec-M03 v3.9)');

select * from finish();
rollback;
