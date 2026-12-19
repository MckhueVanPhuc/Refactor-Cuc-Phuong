import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import pkg from './package.json' with { type: 'json' };

// Production chỉ khi Vercel build môi trường production; mọi build khác giữ dấu
// "BẢN THỬ" trên ảnh QR (research R-13, fail-safe).
const isProductionBuild = process.env.VERCEL_ENV === 'production';

// Source map cho Sentry (báo cáo hiệu năng 2026-12-08 §8.4 P7): chỉ build Production có đủ SENTRY_AUTH_TOKEN,
// SENTRY_ORG, SENTRY_PROJECT (biến build trên Vercel, không có tiền tố VITE_ nên không vào bundle). Source map `hidden`
// (không chèn sourceMappingURL), tải lên Sentry kèm debug ID rồi xóa mọi `.map` khỏi dist trước khi deploy: mã nguồn
// không công khai. Thiếu biến → không sinh source map, build như cũ.
const sentryUpload =
  isProductionBuild && Boolean(process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT);

// Tên chunk theo thư mục nguồn (`m01-catalog`, `m03-auth`…) để precache loại được phần chỉ online của M03
// (research M01 R-14; M03 R-24) mà không phải liệt kê từng màn. Chunk màn lazy lấy tên theo module của màn
// (module dùng chung chỉ nằm trong chunk đó khi không màn nào khác cần); chunk chung lẫn nhiều module giữ tên mặc định.
const MODULE_DIR = /(?:^|\/)src\/modules\/(m0\d)\/([^/]+)\//;
// Thư viện decode QR chỉ scanner của M02 dùng: tính như file của src/modules/m02/scanner/ để chunk lazy
// `m02-scanner` giữ tên dù Rollup gộp thư viện vào cùng chunk (research M02 R-13, R-17)
const M02_SCANNER_VENDOR = /\/node_modules\/(?:@zxing\/|ts-custom-error\/)/;
// Màn `/trip` nằm ở session/ nhưng contract gọi chunk là `m02-trip` (field-ui-flow-contract §1)
const CHUNK_ALIASES: Record<string, string> = { 'm02-session': 'm02-trip' };
// Mascot Mila: chunk lazy của host (và engine khi chỉ host dùng) tên `mascot` (specs/005 research R-09)
const MASCOT_DIR = /(?:^|\/)src\/(?:app|shared)\/mascot\//;
// Park Map: overlay lazy + maplibre-gl + pmtiles (và fflate của pmtiles) vào chunk `map` (specs/015 research R-05).
// Chỉ chunk có maplibre-gl mang tên `map`; chunk host nhỏ (bong bóng) giữ tên mặc định.
const MAP_CHUNK =
  /(?:^|\/)(?:src\/(?:app|shared)\/map\/|assets\/map\/|assets\/mascot\/web\/ma-02-map-240\.webp|node_modules\/(?:maplibre-gl|pmtiles|fflate)\/)/;

const isMapChunk = (ids: readonly string[]) =>
  ids.length > 0 && ids.every((id) => MAP_CHUNK.test(id)) && ids.some((id) => id.includes('/node_modules/maplibre-gl/'));

function chunkPrefix(facadeModuleId: string | null | undefined, moduleIds: readonly string[]): string | undefined {
  // Xét cả chunk trước khi theo facade: facade của chunk bản đồ là MapOverlay.tsx, maplibre-gl nằm trong moduleIds
  if (isMapChunk(moduleIds.map((id) => id.replaceAll('\\', '/')))) return 'map';
  if (facadeModuleId) return chunkPrefix(null, [facadeModuleId]);
  const ids = moduleIds
    .map((id) => id.replaceAll('\\', '/'))
    .map((id) => (M02_SCANNER_VENDOR.test(id) ? 'src/modules/m02/scanner/vendor/' : id));
  if (ids.length === 0) return undefined;
  // Thư viện in QR chỉ M03 dùng (nạp lazy ở renderQr.ts)
  if (ids.some((id) => id.includes('/node_modules/qrcode/')) && ids.every((id) => id.includes('/node_modules/'))) {
    return 'qrcode';
  }
  if (ids.every((id) => MASCOT_DIR.test(id))) return 'mascot';
  const matches = ids.map((id) => MODULE_DIR.exec(id));
  if (matches.some((match) => !match)) return undefined;
  const modules = new Set(matches.map((match) => match![1]));
  if (modules.size !== 1) return undefined;
  const dirs = new Set(matches.map((match) => match![2]));
  const [module] = modules;
  if (dirs.size !== 1) return `${module}-[name]`;
  const prefix = `${module}-${[...dirs][0]}`;
  return CHUNK_ALIASES[prefix] ?? prefix;
}

// Icon cài đặt PWA: manifest cần URL cố định, còn ảnh Vite xử lý thì mang hash. Chép nguyên file từ
// assets/icons/ (nơi duy nhất chứa icon, design-system §7) vào `pwa/` của bản build; precache nhận theo globPatterns.
const PWA_ICONS = ['pwa-192.png', 'pwa-512.png', 'pwa-maskable-512.png'];

function pwaIcons(): Plugin {
  return {
    name: 'cuc-phuong:pwa-icons',
    apply: 'build',
    generateBundle() {
      for (const file of PWA_ICONS) {
        this.emitFile({ type: 'asset', fileName: `pwa/${file}`, source: readFileSync(`assets/icons/${file}`) });
      }
    },
  };
}

// Tài nguyên bản đồ offline (PMTiles, glyphs, style): chép nguyên `assets/map/**` vào `dist/assets/map/**` với URL cố
// định `/assets/map/...` mà style.json trỏ tới. URL nằm dưới `/assets/` nên rewrite `/((?!assets/).*)` của vercel.json
// không biến thành index.html; precache nhận qua globPatterns (specs/015 research R-02, R-05). Dev server của Vite tự
// phục vụ file từ thư mục gốc nên plugin chỉ chạy lúc build.
const MAP_ASSETS_DIR = 'assets/map';

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

function parkMapAssets(): Plugin {
  return {
    name: 'cuc-phuong:park-map-assets',
    apply: 'build',
    generateBundle() {
      for (const file of listFiles(MAP_ASSETS_DIR)) {
        const fileName = `${MAP_ASSETS_DIR}/${relative(MAP_ASSETS_DIR, file).split(sep).join('/')}`;
        this.emitFile({ type: 'asset', fileName, source: readFileSync(file) });
      }
    },
  };
}

// Chunk mà entry import tĩnh (đệ quy) và CSS của chúng: app shell phải có đủ khi mở offline. Tên chunk do bundler
// quyết định nên chunk helper chỉ chứa module M03 mà router cần ngay (lỗi, auth) vẫn có thể mang tên `m03-*` khi đồ thị
// chunk thay đổi (lần đầu lộ ra khi thêm chunk lazy `map`, specs/015 T034). Precache dựa vào tập này thay vì chỉ theo tên.
const appShellFiles = new Set<string>();

function appShellClosure(): Plugin {
  return {
    name: 'cuc-phuong:app-shell-closure',
    apply: 'build',
    generateBundle(_options, bundle) {
      appShellFiles.clear();
      const visit = (fileName: string) => {
        if (appShellFiles.has(fileName)) return;
        appShellFiles.add(fileName);
        const output = bundle[fileName];
        if (output?.type !== 'chunk') return;
        for (const css of output.viteMetadata?.importedCss ?? []) appShellFiles.add(css);
        for (const imported of output.imports) visit(imported);
      };
      for (const output of Object.values(bundle)) if (output.type === 'chunk' && output.isEntry) visit(output.fileName);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const appVersion = env.VITE_APP_VERSION || pkg.version;

  return {
    plugins: [
      react(),
      pwaIcons(),
      parkMapAssets(),
      appShellClosure(),
      VitePWA({
        strategies: 'generateSW',
        // Cập nhật kiểu prompt: không tự reload, update coordinator quyết định lúc áp (research R-22)
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          name: 'Cúc Phương Quest',
          short_name: 'Cúc Phương Quest',
          lang: 'vi',
          start_url: '/',
          display: 'standalone',
          // Thanh tiêu đề khi chạy như app cài đặt = --color-m01-deep; màn chờ nền trắng như nền icon.
          // Manifest không đọc được CSS variable nên giữ literal (thay mặc định #42b883 của plugin).
          theme_color: '#163c2d',
          background_color: '#ffffff',
          // Icon vuông dựng từ logo-emblem.png theo yêu cầu chủ dự án 2026-11-08 (thay chỗ trống của T007; DV-65)
          icons: [
            { src: '/pwa/pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa/pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/pwa/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // App shell offline: mọi JS/CSS/HTML/font/icon của build, gồm chunk lazy của M01 và M02 (research M01 R-14)
          // Logo WebP (CHG-PERF-2026-12-08-01) vào precache để thanh app vẫn có logo khi offline (bản PNG cũ được precache qua `png`)
          // Ảnh Mila: cỡ nhỏ vào precache (240; avatar 96), cỡ lớn 480/192 nạp khi cần (specs/005 research R-09; MAS-NFR-01)
          // Park Map: PMTiles, glyphs tiếng Việt và style tải sẵn cho mọi khách ở lần mở đầu (OD-MAP-06; specs/015 R-05)
          globPatterns: ['**/*.{js,css,html,woff,woff2,png,svg,ico,webmanifest}', 'assets/ma-*-240-*.webp', 'assets/ma-11-avatar-96-*.webp', 'assets/logo-emblem-*.webp', 'assets/map/**/*.{pmtiles,pbf,json,webp}'],
          // Chunk `map` (maplibre-gl) và cuc-phuong.pmtiles vượt mức 2 MiB mặc định của Workbox (specs/015 R-05)
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          // M03 chỉ online: không precache màn quản trị và thư viện in QR (M03 R-24)
          // Icon cài đặt trong `pwa/` do trình duyệt tự tải lúc cài, không cần nằm trong app shell offline
          // Ảnh logo gốc cỡ lớn (icon.png 568 KB, logo-emblem.png 226 KB) không màn nào dùng: không precache (CHG-PERF-2026-12-08-01)
          // Chunk `m03-*` loại ở manifestTransforms bên dưới, trừ chunk thuộc app shell (appShellClosure)
          globIgnores: ['**/node_modules/**/*', 'assets/qrcode-*', 'pwa/**', 'assets/icon-*.png', 'assets/logo-emblem-*.png'],
          manifestTransforms: [
            async (entries) => ({
              manifest: entries.filter((entry) => !entry.url.startsWith('assets/m03-') || appShellFiles.has(entry.url)),
              warnings: [],
            }),
          ],
          // `/q/{qrIdentifier}` và mọi route SPA mở từ app shell khi offline (spec-M01 §9.3; BR-M02-025)
          navigateFallback: '/index.html',
          // File tĩnh mở trực tiếp (robots.txt cho crawler) không được thay bằng app shell (báo cáo hiệu năng §11)
          navigateFallbackDenylist: [/^\/robots\.txt$/],
          // Service worker đầu tiên điều khiển trang ngay, để chunk chưa nạp vẫn lấy được từ precache nếu mất mạng
          // ngay trong lần mở đầu. Không bật skipWaiting: bản mới vẫn chờ người dùng đồng ý (prompt; DV-24)
          clientsClaim: true,
          // Không runtime-cache Supabase API, Auth, response quản trị hay media đã ký (constitution VI)
          runtimeCaching: [],
          // Không sinh sw.js.map / workbox-*.js.map (chỉ có khi build bật source map cho Sentry; §8.4 P7)
          sourcemap: false,
        },
      }),
      // Phải đứng cuối danh sách plugin (hướng dẫn của Sentry)
      ...(sentryUpload
        ? sentryVitePlugin({
            // sentryUpload chỉ true khi cả ba biến đều có
            org: process.env.SENTRY_ORG!,
            project: process.env.SENTRY_PROJECT!,
            authToken: process.env.SENTRY_AUTH_TOKEN!,
            telemetry: false,
            // Debug ID ghép file JS với source map; không cần tạo release trên Sentry. Không tạo deploy/commit cho
            // release: trên Vercel plugin tự tạo deploy cho release không tồn tại → log lỗi 404 (build 2026-12-10)
            release: { create: false, finalize: false, inject: false, deploy: false, setCommits: false },
            sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
          })
        : []),
    ],
    build: {
      sourcemap: sentryUpload ? 'hidden' : false,
      rolldownOptions: {
        output: {
          // Module của src/modules mà entry import tĩnh (router, provider, helper lỗi…) gom về một chunk app shell, để
          // thêm một điểm import() mới (chunk `map`, specs/015 T034) không làm chúng tách thành file `m0x-*` lẻ — tên đó
          // dành cho chunk màn lazy (M01 R-14, M03 R-24, qr-link-chunks.spec)
          codeSplitting: {
            groups: [{ name: 'app-shell', test: /[\\/]src[\\/]modules[\\/]/, tags: ['$initial'] }],
          },
          chunkFileNames: (chunk) => {
            const prefix = chunkPrefix(chunk.facadeModuleId, chunk.moduleIds);
            return prefix ? `assets/${prefix}-[hash].js` : 'assets/[name]-[hash].js';
          },
          // CSS của một chunk màn mang `originalFileNames` là file nguồn của màn đó
          assetFileNames: (asset) => {
            const prefix = chunkPrefix(null, asset.originalFileNames);
            return prefix ? `assets/${prefix}-[hash][extname]` : 'assets/[name]-[hash][extname]';
          },
        },
      },
    },
    define: {
      __IS_PRODUCTION_BUILD__: JSON.stringify(isProductionBuild),
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
    },
  };
});
