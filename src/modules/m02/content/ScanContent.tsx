// Nội dung của một kết quả quét, dùng chung cho SCR-M02-002 (ContentPage) và SCR-M02-004 (QrLinkPage) (tasks T056,
// T082; screen spec SCR-M02-002 §3–§6, SCR-M02-004 E-02). Nội dung là của đúng mã đã quét (BR-M02-014). Online `VALID` →
// nội dung live + audio/video lọc theo ngôn ngữ; lỗi nguồn → nội dung gói, không bao giờ có media (BR-M02-016). Lỗi ảnh
// hay media không gỡ lượt ghé đã ghi (SC-M02-004). Lượt ghé điểm cuối vừa ghi lần đầu → câu hỏi kết thúc chuyến một lần.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { OFFLINE_DOWNLOADS_ANCHOR, PATHS } from '../../../app/paths';
import { emitMascotEvent, MascotSlot, useMascotConfirms } from '../../../shared/mascot/index';
import { TintIcon } from '../../../shared/ui/Icon';
import { markFinalPrompt } from '../end/finalPromptSignal';
import { useM02DisplayLanguage, useM02Messages } from '../i18n/useM02Messages';
import { FieldNotice } from '../layout/FieldLayout';
import { Toast } from '../../../shared/ui/Toast';
import { FREE_VISITOR_TOAST_MS, FreeVisitorHint } from '../qr-link/FreeVisitorHint';
import type { ScanResult } from '../scan/processScan';
import { useSession, useSessionVisits } from '../storage/readers';
import { Gallery } from './Gallery';
import { filterMedia } from './mediaFilter';
import { MediaList } from './MediaList';
import styles from './ScanContent.module.css';
import { markUnlock } from '../journey/unlockSignal';
import { ScanNotice } from './ScanNotice';
import { selectContentSource, type ContentView } from './selectContentSource';
import { usePackageImage } from './usePackageImage';
import { useSignedUrls } from './useSignedImage';

/** Giờ thiết bị dạng hh:mm dd/mm/yyyy (OQ-SCR-M02-002-003). */
function visitTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Ảnh lỗi hoặc thiếu → ô trung tính cùng kích thước (screen spec "Media error"; research R-12). */
function ImageOrPlaceholder({ src, alt }: { src: string | null | undefined; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (src === undefined) return <div className={styles.imageSlot} aria-hidden="true" />;
  if (!src || failed) return <div className={`${styles.imageSlot} ${styles.placeholder}`} data-image="placeholder" aria-hidden="true" />;
  return <img className={styles.image} src={src} alt={alt} onError={() => setFailed(true)} />;
}

function PackageImage({ routeId, contentVersion, sourceRef, alt }: { routeId: string; contentVersion: number; sourceRef: string; alt: string }) {
  return <ImageOrPlaceholder src={usePackageImage(routeId, contentVersion, sourceRef)} alt={alt} />;
}

function LiveArticle({ view, stamped }: { view: Extract<ContentView, { kind: 'LIVE' }>; stamped: boolean }) {
  const messages = useM02Messages();
  const language = useM02DisplayLanguage();
  const urls = useSignedUrls([...view.images, ...view.media.map((m) => m.sourceRef)]);
  const objectName = view.objectName[language];
  const media = filterMedia(view.media, language, messages);
  return (
    <>
      <ArticleHeader checkpointName={view.checkpointName[language]} objectName={objectName} stamped={stamped} />
      {/* Mila ăn mừng lượt ghé mới ngay dưới ảnh đầu trang, không đè toast cố định (spec-Mascot §5.1; specs/005 T040) */}
      <MascotSlot id="content-toast" modes={['AVATAR']} />
      {urls && <MediaList items={media} urls={urls} />}
      <Gallery
        slides={view.images.map((ref) => ({
          key: ref,
          node: <ImageOrPlaceholder src={urls === undefined ? undefined : (urls.get(ref) ?? null)} alt={objectName} />,
        }))}
      />
      <About objectName={objectName} text={view.introduction[language].introductionText} />
    </>
  );
}

function PackageArticle({ view, stamped }: { view: Extract<ContentView, { kind: 'PACKAGE' }>; stamped: boolean }) {
  const language = useM02DisplayLanguage();
  const objectName = view.objectName[language];
  return (
    <>
      <ArticleHeader checkpointName={view.checkpointName[language]} objectName={objectName} stamped={stamped} />
      {/* Mila ăn mừng lượt ghé mới ngay dưới ảnh đầu trang, không đè toast cố định (spec-Mascot §5.1; specs/005 T040) */}
      <MascotSlot id="content-toast" modes={['AVATAR']} />
      <Gallery
        slides={view.images.sourceRefs.map((ref) => ({
          key: ref,
          node: <PackageImage routeId={view.images.routeId} contentVersion={view.images.contentVersion} sourceRef={ref} alt={objectName} />,
        }))}
      />
      <About objectName={objectName} text={view.introduction[language].introductionText} />
    </>
  );
}

/**
 * Đầu trang trên ảnh rừng: tên điểm dừng dạng viên có ghim, tên đối tượng cỡ lớn (E-SCR-M02-002-02, -03). `stamped`: lượt
 * ghé vừa ghi → dấu lá đóng lên viên tên điểm (CHG-UX-2026-12-26-01); trang trí, câu xác nhận vẫn là thông tin chính.
 */
function ArticleHeader({ checkpointName, objectName, stamped }: { checkpointName: string; objectName: string; stamped: boolean }) {
  return (
    <div className={styles.hero}>
      <p className={styles.checkpoint} data-stamped={stamped ? '' : undefined}>
        <TintIcon name="map-pin" />
        {checkpointName}
        {stamped && (
          <span className={styles.stamp} data-visit-stamp="" aria-hidden="true">
            <TintIcon name="leaf" />
          </span>
        )}
      </p>
      <h1 className={styles.object}>{objectName}</h1>
    </div>
  );
}

/** Phần giới thiệu (E-SCR-M02-002-04): tiêu đề "Giới thiệu {tên}" có icon, giữ dấu xuống dòng tác giả gõ. */
function About({ objectName, text }: { objectName: string; text: string }) {
  const messages = useM02Messages();
  const titleId = useId();
  return (
    <section className={styles.about} aria-labelledby={titleId}>
      <h2 className={styles.sectionTitle} id={titleId}>
        <TintIcon name="document" />
        {messages.content.aboutTitle({ name: objectName })}
      </h2>
      <p className={styles.introduction}>{text}</p>
    </section>
  );
}

function Notice({ tone, children, role = 'status' }: { tone: 'info' | 'warning'; children: ReactNode; role?: 'status' | 'alert' }) {
  return (
    <div className={`${styles.notice} ${styles[tone]}`} role={role}>
      {children}
    </div>
  );
}

/** Lượt ghé vừa ghi, theo cùng khóa Mila dùng cho phản ứng một lần (`VISIT:<visitRef>`). */
function newVisitRef(scan: ScanResult): string | null {
  if (!scan.visitCreated || !scan.visit) return null;
  return [scan.visit.sessionId, scan.visit.checkpointId, scan.visit.checkedInAt].join(':');
}

/**
 * Không xem được nội dung (E-SCR-M02-002-10, -13; CHG-MASCOT-2026-11-27-09): một thẻ có tên điểm, câu cố định và việc
 * du khách làm được tiếp — điểm cần gói: mở Cài đặt › Tuyến đã tải về khi có mạng; điểm cần mạng: thử lại.
 */
function UnavailableCard({
  view,
  visitCreated,
  onRetry,
}: {
  view: Extract<ContentView, { kind: 'NO_OFFLINE' }>;
  visitCreated: boolean;
  onRetry: (() => void) | undefined;
}) {
  const messages = useM02Messages();
  const language = useM02DisplayLanguage();
  const needsPackage = view.reason === 'MISSING_RESOURCE';
  return (
    <Notice tone="info" role="alert">
      {visitCreated && (
        <p className={styles.noticeRecorded}>
          <TintIcon name="check-circle" className={styles.noticeRecordedIcon} />
          {messages.trip.visitRecorded}
        </p>
      )}
      <p className={styles.noticeTitle} data-unavailable={view.reason}>
        {view.checkpointName[language]}
      </p>
      <p className={styles.noticeText}>{needsPackage ? messages.notice.noOfflineResource : messages.content.needsNetwork}</p>
      {needsPackage ? (
        <>
          <p className={styles.noticeSecondary}>{messages.content.downloadHint}</p>
          <Link className={styles.noticeAction} to={{ pathname: PATHS.offline, hash: OFFLINE_DOWNLOADS_ANCHOR }}>
            {messages.content.openResources}
          </Link>
        </>
      ) : (
        <>
          {visitCreated && <p className={styles.noticeSecondary}>{messages.content.needsNetworkSaved}</p>}
          {onRetry && (
            <button type="button" className={styles.noticeAction} onClick={onRetry}>
              {messages.content.retry}
            </button>
          )}
        </>
      )}
    </Notice>
  );
}

function ContentNotices({ scan, view, onRetry }: { scan: ScanResult; view: ContentView | undefined; onRetry: (() => void) | undefined }) {
  const messages = useM02Messages();
  // Lời xác nhận lượt ghé (spec-M02 §8, clarification 4): toast, hoặc bong bóng của Mila khi Mila hiện được
  // (spec-Mascot BR-MAS-24). v3.4: điểm cuối cũng vậy — câu hỏi kết thúc chuyến hiện ở màn chuyến đi (BR-M02-021).
  const confirmedBy = useMascotConfirms(newVisitRef(scan));
  const toastKeySuffix = `${scan.qrIdentifier}:${scan.visit?.checkedInAt ?? 'view'}`;
  return (
    <>
      {/* Lượt ghé vừa ghi: toast nổi, không đẩy nội dung xuống. Với NO_OFFLINE đã xác nhận ngay trong thẻ để toast không đè lên thẻ */}
      {scan.visitCreated && confirmedBy === 'toast' && view !== undefined && view.kind !== 'NO_OFFLINE' && (
        <Toast key={scan.visit?.checkedInAt ?? scan.qrIdentifier} closeLabel={messages.toast.close}>
          {messages.trip.visitRecorded}
        </Toast>
      )}
      {/* Thông báo nguồn dự phòng và gói cũ hiển thị dạng Toast nổi để không đẩy ảnh bìa đầu trang xuống */}
      {scan.display.kind === 'PACKAGE' && view?.kind === 'PACKAGE' && (
        <Toast key={`source-failure:${toastKeySuffix}`} closeLabel={messages.toast.close} icon="offline" tone="info">
          {messages.notice.sourceFailureInJourney}
        </Toast>
      )}
      {view?.kind === 'PACKAGE' && view.outdated && (
        <Toast key={`outdated:${toastKeySuffix}`} closeLabel={messages.toast.close} icon="alert-circle" tone="warning">
          {messages.content.outdatedPackage}
        </Toast>
      )}
      <FieldNotice>
        {view?.kind === 'NO_OFFLINE' && <UnavailableCard view={view} visitCreated={scan.visitCreated} onRetry={onRetry} />}
        {(view?.kind === 'CLOSED' || view?.kind === 'INVALID' || view?.kind === 'CONNECTION_NEEDED') && (
          <ScanNotice kind={view.kind} notCounted={scan.session && !scan.freeVisitor ? 'plain' : null} onRetry={onRetry} />
        )}
      </FieldNotice>
      {/* Gợi ý khách tự do: toast nổi 4 giây ngay dưới thanh app, không đẩy nội dung (BUG-015; CHG-MASCOT-2026-11-27-08
          D9, chủ dự án chọn 2026-11-27). Liên kết "Chọn tuyến" ở cuối bài (FreeVisitorHint) */}
      {scan.freeVisitor && (
        <Toast key={`free:${scan.qrIdentifier}`} closeLabel={messages.toast.close} durationMs={FREE_VISITOR_TOAST_MS} icon="compass" tone="info">
          {messages.notice.freeVisitor}
        </Toast>
      )}
    </>
  );
}

export function ScanContent({
  scan,
  qrIdentifier,
  showBack,
  backTo = PATHS.m02SessionEntry,
  onRetry,
}: {
  /** `undefined` = đang tra cứu */
  scan: ScanResult | undefined;
  qrIdentifier: string;
  /** "Quay lại" về phiên (SCR-M02-001); khách tự do ở `/q/…` không có phiên để quay lại */
  showBack: boolean;
  /** Đích của "Quay lại"; mặc định là hành trình của phiên */
  backTo?: string;
  /** "Thử lại" khi chưa kiểm tra được mã hoặc điểm cần mạng: trang chạy lại đúng luồng của mã này (CHG-…-09) */
  onRetry?: () => void;
}) {
  const messages = useM02Messages();
  const [view, setView] = useState<ContentView | undefined>(undefined);
  useScanMascotSignals(scan);
  // Lượt ghé điểm cuối vừa ghi lần đầu → câu hỏi kết thúc chuyến chờ ở màn chuyến đi (spec-M02 v3.4 BR-M02-021; FR-M02-023)
  const finalVisitRef = scan?.finalPromptNeeded && scan.session ? newVisitRef(scan) : null;
  const finalSessionId = scan?.session?.sessionId;
  useEffect(() => {
    if (finalVisitRef && finalSessionId) markFinalPrompt(finalSessionId, finalVisitRef);
  }, [finalVisitRef, finalSessionId]);

  useEffect(() => {
    if (!scan) return undefined;
    let cancelled = false;
    setView(undefined);
    void selectContentSource(scan).then((next) => {
      if (!cancelled) setView(next);
    });
    return () => {
      cancelled = true;
    };
  }, [scan]);

  return (
    <>
      {scan && <ContentNotices scan={scan} view={view} onRetry={onRetry} />}
      <article className={styles.article} data-qr={qrIdentifier} data-view={view?.kind ?? 'LOADING'}>
        {!view && (
          <p className={styles.loading} role="status">
            {messages.trip.lookingUp}
          </p>
        )}
        {view?.kind === 'LIVE' && <LiveArticle view={view} stamped={scan?.visitCreated ?? false} />}
        {view?.kind === 'PACKAGE' && <PackageArticle view={view} stamped={scan?.visitCreated ?? false} />}
        {scan?.visit && <p className={styles.visitTime}>{messages.content.scannedAt({ time: visitTime(scan.visit.checkedInAt) })}</p>}
      </article>
      {/* Khách tự do: Mila và nút "Chọn tuyến" ở cuối bài, luôn còn đường về danh mục khi toast đã đóng */}
      {scan?.freeVisitor && <FreeVisitorHint />}
      {showBack && (
        <Link
          className={styles.back}
          to={backTo}
          // Mila nhắc cất máy khi quay về hành trình sau một lượt ghé mới (spec-Mascot BR-MAS-13; specs/005 T066).
          // Chỉ phát tín hiệu; điều hướng của link giữ nguyên
          onClick={() => {
            // Sau lượt quét điểm cuối, màn chuyến đi mở câu hỏi kết thúc chuyến: Mila không nhắc cất máy (MAS-B-056)
            const afterNewVisit = Boolean(scan?.visitCreated && !scan.finalPromptNeeded);
            emitMascotEvent({ type: 'm02.content.backPressed', afterNewVisit });
            // Hiệu ứng mở khóa ở màn chuyến đi (specs/006 R-05): chỉ đánh dấu UI, không đổi điều hướng hay dữ liệu
            if (scan?.visitCreated && scan.visit) markUnlock(scan.visit.checkpointId);
          }}
        >
          {messages.content.back}
        </Link>
      )}
    </>
  );
}

/**
 * Tín hiệu cho Mila (specs/005 contracts/mascot-event-contract.md §3; T040): kết quả quét, và lượt ghé vừa ghi lần đầu
 * kèm tiến độ "{k}/{n}" đọc từ phiên hiện có. Phát sau khi lượt ghé đã commit (processScan), không đổi hiển thị.
 */
function useScanMascotSignals(scan: ScanResult | undefined) {
  const recordedIn = scan?.visitCreated ? scan.session?.sessionId : undefined;
  const session = useSession(recordedIn);
  const visits = useSessionVisits(recordedIn);

  useEffect(() => {
    if (!scan) return;
    emitMascotEvent({
      type: 'm02.scan.resolved',
      display: scan.display.kind,
      hasSession: scan.session !== null,
      freeVisitor: scan.freeVisitor,
      visitCreated: scan.visitCreated,
      // Có phiên mà quét được nội dung live nhưng không có lượt ghé → mã ngoài hành trình
      inJourney: scan.visit !== null,
      finalPromptNeeded: scan.finalPromptNeeded,
    });
  }, [scan]);

  const sessionRow = session.status === 'ready' ? session.value : null;
  const visitCount = visits.status === 'ready' ? visits.value.length : null;
  useEffect(() => {
    if (!scan?.visitCreated || !scan.visit || !sessionRow || visitCount === null) return;
    const visit = scan.visit;
    emitMascotEvent({
      type: 'm02.visit.recorded',
      sessionRef: sessionRow.sessionId,
      visitRef: [visit.sessionId, visit.checkpointId, visit.checkedInAt].join(':'),
      k: visitCount,
      n: sessionRow.journeyCheckpoints.length,
      isFinal: scan.finalPromptNeeded,
    });
  }, [scan, sessionRow, visitCount]);
}
