import { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { RouterProvider } from 'react-router';
import { registerM02BusyCheck } from '../modules/m02/pwa/registerBusy';
import { buttonFx, useMotionAttributes } from '../shared/motion/index';
import { setMusicActive, startBackgroundMusic, startSoundEffects } from '../shared/music/index';
import { whenIdle } from './analytics/whenIdle';
import { LazyParkMapHost } from './map/loadHost';
import { loadMascotHost } from './mascot/loadHost';
import { isMusicPath } from './musicScope';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { createAppRouter } from './router';

export function App() {
  const [router] = useState(createAppRouter);
  // Mascot Mila (specs/005): host lazy, chỉ khi VITE_FEATURE_MASCOT=on
  const [MascotHost] = useState(loadMascotHost);
  // Mức chuyển động → data-motion / data-decor trên <html> cho CSS (specs/006 R-02)
  useMotionAttributes();

  useEffect(() => {
    // Nhạc nền (CHG-MUSIC-2026-12-07-01): nghe tương tác đầu tiên, trang ẩn/hiện, lý do tạm dừng
    startBackgroundMusic();
    // Hiệu ứng âm thanh (CHG-AUDIO-2026-12-07-02): đánh thức AudioContext trong lần tương tác
    startSoundEffects();
    // M02: không áp bản mới khi có phiên đang chạy hoặc đang quét/đồng bộ (research M02 R-15). Đồng bộ, trước mọi import()
    // động, để điều kiện bận có mặt trước khi người dùng kịp bấm Cập nhật.
    registerM02BusyCheck();
    // Cầu nối test E2E chỉ ở MODE e2e/fake; import() động trong nhánh này để không vào bundle production
    // Playwright chỉ bấm khi phần tử đứng yên; nút lơ lửng (T3, design-system §4.3.1a) không bao giờ đứng yên. Chỉ khi
    // trình duyệt do Playwright điều khiển và không phải build Production: dừng lơ lửng (vệt sáng không làm nút di chuyển
    // nên giữ). Gồm cả `npm run dev` của các project *-local-stack, không chỉ MODE e2e/fake. Xem bằng mắt vẫn có lơ lửng
    // (CHG-AUDIO-2026-12-07-02).
    if (!__IS_PRODUCTION_BUILD__ && navigator.webdriver) {
      const still = document.createElement('style');
      still.dataset['e2eStillButtons'] = '';
      still.textContent = `.${buttonFx.float} { animation: none !important; }`;
      document.head.append(still);
    }
    if (import.meta.env.MODE === 'e2e' || import.meta.env.MODE === 'fake') {
      void import('../shared/testing/e2eHooks').then((hooks) => hooks.installTestHooks());
      void import('../modules/m01/testing/e2eHooks').then((hooks) => hooks.registerM01TestHooks());
      void import('../modules/m02/testing/e2eHooks').then((hooks) => hooks.registerM02TestHooks());
    }
    // Số liệu vận hành và error tracker chỉ ở build Production; import() động để không vào bundle khác; lỗi nạp không ảnh hưởng app (T210; CHG-OBS-2026-12-08-01)
    // Hoãn tới lúc trình duyệt rảnh (tối đa 3 s) để không tăng TBT lúc trang đang dựng (báo cáo hiệu năng §8.4 P4)
    if (__IS_PRODUCTION_BUILD__) {
      whenIdle(() => {
        void import('./analytics/startAnalytics').then((analytics) => analytics.startAnalytics()).catch(() => undefined);
        void import('./analytics/errorTracker').then((tracker) => tracker.startErrorTracker()).catch(() => undefined);
      });
    }
    void import('./pwa/registerServiceWorker').then((sw) => sw.registerServiceWorker());
    // M01: candidate gói mồ côi của tab đã đóng giữa lúc tải → thao tác lỗi (research M01 R-08)
    void import('../modules/m01/offline-package/recoverOrphans').then((m01) => m01.recoverM01Orphans());
    // M02: nhạc nền im trong lúc có chuyến đang chạy (BR-M02-027 v3.9)
    void import('../modules/m02/session/quietTrip').then((m02) => m02.startQuietTrip());
    // M02: tự đóng phiên quá 24 giờ khi mở app và khi trang hiện lại (BR-M02-022; research M02 R-09)
    void import('../modules/m02/session/autoEndTriggers').then((m02) => m02.startAutoEndTriggers());
    // M02: gửi phiên terminal khi mở app, trang hiện lại, có mạng lại (research M02 R-11)
    void import('../modules/m02/sync/startSync').then((m02) => m02.startSync());
  }, []);

  // Lời nhắc cập nhật chỉ trên route du khách: theo dõi đường dẫn của router (tasks M01 T093)
  const pathname = useSyncExternalStore(router.subscribe, () => router.state.location.pathname);
  // Nhạc nền chỉ trên màn M01 và màn kết quả chuyến đi (BR-M01-018 v3.9)
  useEffect(() => setMusicActive(isMusicPath(pathname)), [pathname]);

  return (
    <>
      <RouterProvider router={router} />
      <UpdatePrompt pathname={pathname} />
      {/* Park Map (specs/015): host nạp lazy lúc khởi động, màn bản đồ (maplibre-gl) nạp lazy khi mở */}
      <Suspense fallback={null}>
        <LazyParkMapHost pathname={pathname} />
      </Suspense>
      {MascotHost && (
        <Suspense fallback={null}>
          <MascotHost pathname={pathname} navigate={(path) => void router.navigate(path)} />
        </Suspense>
      )}
    </>
  );
}
