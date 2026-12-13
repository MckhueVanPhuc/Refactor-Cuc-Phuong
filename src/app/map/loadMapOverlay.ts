// Nạp lazy màn bản đồ: maplibre-gl, pmtiles và overlay chỉ nằm trong chunk `map`, không vào chunk trang đầu
// (spec-Map US-MAP-05.3, SC-MAP-005; specs/015-park-map tasks T031; research R-05).
import { lazy } from 'react';

export const loadMapOverlay = () => import('./MapOverlay');

export const LazyMapOverlay = lazy(() => loadMapOverlay().then((module) => ({ default: module.MapOverlay })));
