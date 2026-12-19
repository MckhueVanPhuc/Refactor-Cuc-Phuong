// Public entry của Park Map (specs/015-park-map tasks T020; research R-04). Module và UI dùng chung chỉ import từ đây.
// Không xuất pmtilesSource: chỉ chunk lazy `map` được kéo `pmtiles` (research R-05).
export {
  isInsideParkBounds,
  overviewMaxBounds,
  PARK_BOUNDS,
  PARK_CENTER,
  PARK_DEFAULT_ZOOM,
  PARK_MAX_ZOOM,
  PARK_MIN_ZOOM,
  PARK_VIEW_BOUNDS,
  TILE_COVERAGE_BOUNDS,
  VIETNAM_BOUNDS,
  VIETNAM_MAX_ZOOM,
  VIETNAM_MIN_ZOOM,
  type LatLng,
} from './bounds';
export { MAPPED_CHECKPOINTS, PARK_CHECKPOINTS, type MappedParkCheckpoint, type ParkCheckpoint } from './checkpoints';
export {
  CHECKPOINT_DETAILS,
  FEATURED_CHECKPOINT_IDS,
  getCheckpointDetail,
  type BilingualText,
  type CheckpointDetail,
} from './checkpointDetails';
export { formatApproxDistance, haversineMeters, type MapLanguage } from './distance';
export { clampYRatio, DEFAULT_FAB_POSITION, readFabPosition, writeFabPosition, type FabPosition, type FabSide } from './fabStorage';
export {
  readFreeMapScans,
  readTripMapScans,
  recordMapFreeScan,
  recordMapLastScan,
  recordMapTripScan,
  requestMapReplay,
  resetFreeMapScansForTest,
  takeMapReplays,
  useFreeMapScans,
  useMapLastScan,
  useTripMapScans,
} from './freeScans';
export {
  detectGpsPlatform,
  GPS_PROMPT_STORAGE_KEY,
  hasSeenGpsPrompt,
  markGpsPromptSeen,
  resetGpsPromptForTest,
  type GpsPlatform,
} from './gpsPrompt';
export { matchVisitedPointIds, warnUnknownCheckpoints, type VisitMatch } from './matchVisits';
export { checkpointOfMapQr, mapQrIndexSavedAt, writeMapQrIndex } from './qrIndex';
export { FREE_SCAN_SCOPE, markPointsSeen, unseenPointIds } from './seenVisits';
export { holdMapHidden, isMapHidden, isMapRouteAllowed, subscribeMapHidden, useMapHidden, type MapHideSource } from './visibility';
