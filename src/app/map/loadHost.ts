// Nạp lazy host Park Map lúc app khởi động (specs/015-park-map tasks T025; research R-05; SC-MAP-005): entry chunk
// không đổi, bong bóng hiện ngay sau khi app dựng mà không chặn trang đầu. Màn bản đồ (maplibre-gl) là chunk lazy riêng.
import { lazy } from 'react';

export const LazyParkMapHost = lazy(async () => ({ default: (await import('./ParkMapHost')).ParkMapHost }));
