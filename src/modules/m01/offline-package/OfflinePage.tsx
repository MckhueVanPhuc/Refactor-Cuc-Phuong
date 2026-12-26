// SCR-M01-004 Cài đặt (trước là "Quản lý tài nguyên offline", đổi tên 2026-11-29; FR-M01-009; screen spec §3–§5; OQ-SCR-M01-004-002, 003). Liệt kê gói và
// thao tác gói đã có bản ghi; tải lần đầu nằm ở SCR-M01-003. Không có Cancel khi đang tải (spec-M01 §4.4).
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { OFFLINE_DOWNLOADS_ANCHOR, PATHS } from '../../../app/paths';
import { MascotFigure, MascotSlot } from '../../../shared/mascot/index';
import { MotionSwitch } from '../../../shared/motion/index';
import { MusicSwitch } from '../../../shared/music/index';
import { Dialog } from '../../../shared/ui/Dialog';
import { TintIcon } from '../../../shared/ui/Icon';
import { ForestCritters } from '../layout/ForestCritters';
import { CornerScenery, ForestGround, HillBackdrop } from '../layout/ForestScenery';
import { useM01Services } from '../api/services';
import { catalogStoreFor } from '../catalog/catalogStore';
import { formatCapturedAt } from '../format';
import { useM01Messages } from '../i18n/useM01Messages';
import { useDisplayLanguage } from '../language/useLanguagePreference';
import type { PackageEntry } from '../storage/readers';
import styles from './OfflinePage.module.css';
import { downloadWithMascot } from './mascotSignals';
import type { PackageOpResult } from './packageOps';
import { activeStatusOf, candidateStatusOf, statusLabel, type ActiveStatus, type CandidateStatus } from './packageStatus';
import { PackageProgress } from './PackageProgress';
import { packageOpsFor, usePackageEntries } from './usePackages';

const CHIP_CLASS: Record<ActiveStatus | CandidateStatus, string | undefined> = {
  readyCurrent: styles.chipReady,
  readyOutdated: styles.chipWarn,
  unreadable: styles.chipError,
  downloading: undefined,
  incomplete: styles.chipError,
};

function PackageRow({
  entry,
  lastResult,
  withMila,
  onDownload,
  onDelete,
}: {
  entry: PackageEntry;
  lastResult: PackageOpResult | undefined;
  /** Dòng của lần tải du khách vừa bấm: chỗ Mila nói về lần tải đó (MAS-B-020, 021) */
  withMila: boolean;
  onDownload: () => void;
  onDelete: (name: string) => void;
}) {
  const messages = useM01Messages();
  const language = useDisplayLanguage();
  const services = useM01Services();
  const active = activeStatusOf(entry);
  const candidate = candidateStatusOf(entry);
  const pkg = entry.active?.pkg ?? null;
  const catalog = catalogStoreFor(services.source).getSnapshot();
  const sourceName =
    catalog.status === 'ready' ? catalog.routes.find((route) => route.routeId === entry.routeId)?.name[language] : undefined;
  // OQ-SCR-M01-004-003: tên từ bản lưu, rồi từ dữ liệu tuyến; không có thì câu "không đọc được"
  const name = pkg?.routeEssentials.name[language] ?? sourceName ?? messages.offline.unreadable;
  const busy = candidate === 'downloading';
  const failure = lastResult?.kind === 'failed' ? lastResult.reason : undefined;

  return (
    <li className={styles.row}>
      <h2 className={styles.name}>{name}</h2>
      {entry.active && <p className={styles.meta}>{messages.offline.version({ n: entry.active.contentVersion })}</p>}
      <p className={styles.chips}>
        {active && (active !== 'unreadable' || name !== messages.offline.unreadable) && (
          <span className={`${styles.chip} ${CHIP_CLASS[active] ?? ''}`}>{statusLabel(active, messages)}</span>
        )}
        {candidate && (!active || candidate === 'downloading') && (
          <span className={`${styles.chip} ${CHIP_CLASS[candidate] ?? ''}`} aria-busy={busy}>
            {statusLabel(candidate, messages)}
          </span>
        )}
      </p>
      <PackageProgress busy={busy} ready={active === 'readyCurrent' || active === 'readyOutdated'} label={messages.offline.status.downloading} />
      {pkg && (
        <p className={styles.meta}>
          {messages.offline.essentialsSavedAt({ time: formatCapturedAt(pkg.routeEssentials.capturedAt, language) })}
        </p>
      )}
      {pkg?.offlineRouteMap && <p className={styles.meta}>{messages.offline.hasOfflineRouteMap}</p>}
      {active === 'readyOutdated' && <p className={styles.note}>{messages.offline.outdatedWarning}</p>}
      {withMila && <MascotSlot id="package-panel" modes={['AVATAR']} />}
      {/* Lỗi gói: Mila minh họa cạnh câu cố định (MAS-B-022, 025; chỉ hình từ v1.2) */}
      {failure === 'storage' && (
        <div className={styles.withMila}>
          <MascotFigure pose="confused" size="sm" />
          <p className={styles.error} role="alert">
            {messages.offline.storageError}
          </p>
        </div>
      )}
      {failure && failure !== 'storage' && pkg && (
        <div className={styles.withMila}>
          <MascotFigure pose="confused" size="sm" />
          <p className={styles.error} role="alert">
            {messages.offline.updateFailed}
          </p>
        </div>
      )}
      <div className={styles.actions}>
        <Link className={styles.action} to={PATHS.routeDetail(entry.routeId)}>
          {messages.offline.view}
        </Link>
        {!busy && active === 'readyOutdated' && (
          <button type="button" className={styles.action} onClick={onDownload}>
            {messages.offline.update}
          </button>
        )}
        {!busy && (active === 'unreadable' || (!active && candidate === 'incomplete')) && (
          <button type="button" className={styles.action} onClick={onDownload}>
            {messages.offline.downloadAgain}
          </button>
        )}
        {!busy && (
          <button type="button" className={styles.action} onClick={() => onDelete(name)}>
            {messages.offline.delete}
          </button>
        )}
      </div>
    </li>
  );
}

export function OfflinePage() {
  const messages = useM01Messages();
  const language = useDisplayLanguage();
  const services = useM01Services();
  const entries = usePackageEntries();
  const [results, setResults] = useState<Record<string, PackageOpResult>>({});
  const [pendingDelete, setPendingDelete] = useState<{ routeId: string; name: string } | null>(null);
  // Dòng gói du khách vừa bấm tải: Mila nói ở đó (một slot cho cả màn)
  const [milaRow, setMilaRow] = useState<string | null>(null);
  const ops = packageOpsFor(services);

  async function run(routeId: string, op: () => Promise<PackageOpResult>) {
    const result = await op();
    setResults((previous) => ({ ...previous, [routeId]: result }));
  }

  // M02 mở `/offline#downloads` (thông báo "Mở Cài đặt"): cuộn tới mục Tuyến đã tải về, một lần mỗi lần mở
  const { hash } = useLocation();
  const downloadsRef = useRef<HTMLElement>(null);
  const wantsDownloads = hash === `#${OFFLINE_DOWNLOADS_ANCHOR}`;
  useEffect(() => {
    if (wantsDownloads) downloadsRef.current?.scrollIntoView?.({ block: 'start' });
  }, [wantsDownloads]);

  return (
    <div className={styles.page}>
      {/* Cảnh rừng như màn Danh mục tuyến, không có Mila (chủ dự án 2026-11-29; design-system §9.3d) */}
      <ForestCritters />
      <div className={styles.head}>
        <HillBackdrop />
        <h1 className={styles.title}>
          <TintIcon name="leaf" className={styles.leaf} />
          {messages.screenTitle.offline}
        </h1>
        <CornerScenery />
      </div>
      {/* Công tắc chuyển động duy nhất của Mila (spec-Mascot v1.3 BR-MAS-21; design-system §9.5) */}
      <MotionSwitch language={language} />
      {/* Công tắc "Âm thanh" (nhạc nền + hiệu ứng) ngay dưới công tắc chuyển động (CHG-MUSIC, CHG-AUDIO; FR-M01-016, 017) */}
      <MusicSwitch language={language} />
      {/* Mục Tuyến đã tải về (2026-11-29): tiêu đề mục rồi danh sách gói; bỏ câu giải thích và dòng hướng dẫn quét (chủ dự án
          2026-11-30, cho đỡ rối) — dòng hướng dẫn quét vẫn có ở ô gói của Chi tiết tuyến */}
      <section
        className={styles.downloads}
        id={OFFLINE_DOWNLOADS_ANCHOR}
        ref={downloadsRef}
        aria-labelledby={`${OFFLINE_DOWNLOADS_ANCHOR}-title`}
      >
        <h2 className={styles.sectionTitle} id={`${OFFLINE_DOWNLOADS_ANCHOR}-title`}>
          {messages.settings.downloadsTitle}
        </h2>
        {entries?.length === 0 && (
          <div className={styles.withMila}>
            {/* MAS-B-023: Mila nấp sau lá cạnh câu rỗng (v1.4, Behavior Matrix §3b) */}
            <MascotFigure pose="peek" />
            <p className={styles.empty}>{messages.offline.empty}</p>
          </div>
        )}
        {entries && entries.length > 0 && (
          <ul className={styles.list}>
            {entries.map((entry) => (
              <PackageRow
                key={entry.routeId}
                entry={entry}
                lastResult={results[entry.routeId]}
                withMila={milaRow === entry.routeId}
                onDownload={() => {
                  const active = activeStatusOf(entry);
                  const update = active === 'readyCurrent' || active === 'readyOutdated';
                  setMilaRow(entry.routeId);
                  void run(entry.routeId, () => downloadWithMascot(entry.routeId, update, () => ops.download(entry.routeId)));
                }}
                onDelete={(name) => setPendingDelete({ routeId: entry.routeId, name })}
              />
            ))}
          </ul>
        )}
      </section>
      <Dialog
        open={pendingDelete !== null}
        title={pendingDelete ? messages.offline.deleteConfirm({ name: pendingDelete.name }) : ''}
        safeLabel={messages.offline.deleteKeepAction}
        confirmLabel={messages.offline.deleteConfirmAction}
        onSafe={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) void run(target.routeId, () => ops.remove(target.routeId));
        }}
      />
      {/* Dải cây khép cuối trang, luôn sát thanh tab kể cả khi trang ngắn */}
      <ForestGround className={styles.ground} />
    </div>
  );
}
