// Thẻ tuyến (SCR-M01-001 E-06…14; CHG-CARD-2026-11-30-01): thời gian gọn, chip hướng dẫn viên, "Xem chi tiết".
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { publicationFixture } from '../../../shared/contracts/__fixtures__/publication';
import type { PublishedRoute } from '../../../shared/contracts/publishedRoute';
import { formatDurationShort } from '../format';
import { RouteCard } from './RouteCard';

function renderCard(patch: Partial<PublishedRoute>, language: 'vi' | 'en' = 'vi') {
  const route = { ...publicationFixture().routes.A, ...patch } as PublishedRoute;
  render(
    <MemoryRouter>
      <RouteCard route={route} language={language} thumbnailUrl={undefined} />
    </MemoryRouter>,
  );
}

describe('formatDurationShort', () => {
  it("105 → 1h45', 180 → 3h, 45 → 45'; EN dùng m", () => {
    expect(formatDurationShort(105, 'vi')).toBe("1h45'");
    expect(formatDurationShort(180, 'vi')).toBe('3h');
    expect(formatDurationShort(45, 'vi')).toBe("45'");
    expect(formatDurationShort(105, 'en')).toBe('1h45m');
    expect(formatDurationShort(60, 'en')).toBe('1h');
  });
});

describe('RouteCard', () => {
  it('chỉ "Bắt buộc có hướng dẫn viên" → chip "Cần hướng dẫn viên"', () => {
    renderCard({ guideTags: ['GUIDE_CO_HUONG_DAN_VIEN'] });
    expect(screen.getByText('Cần hướng dẫn viên')).toBeTruthy();
    expect(screen.queryByText('Tự đi được')).toBeNull();
  });

  it('chỉ "Tự tham quan được" → chip "Tự đi được"', () => {
    renderCard({ guideTags: ['GUIDE_TU_THAM_QUAN'] }, 'en');
    expect(screen.getByText('Self-guided')).toBeTruthy();
    expect(screen.queryByText('Guide required')).toBeNull();
  });

  it('dữ liệu còn mang cả hai (sau migration CHG-REC) → an toàn trước: "Cần hướng dẫn viên" (CHG-GUIDE-2026-11-30-02)', () => {
    renderCard({ guideTags: ['GUIDE_CO_HUONG_DAN_VIEN', 'GUIDE_TU_THAM_QUAN'] });
    expect(screen.getByText('Cần hướng dẫn viên')).toBeTruthy();
    expect(screen.queryByText('Tự đi được')).toBeNull();
  });

  it('dữ liệu cũ chưa có guideTags → không chip, vẫn có "Xem chi tiết"; không còn mức độ và "Cần tải trước"', () => {
    // Consumer tolerant (CHG-REC D9): route trước migration không có guideTags
    renderCard({ guideTags: undefined } as unknown as Partial<PublishedRoute>);
    expect(screen.queryByText('Tự đi được')).toBeNull();
    expect(screen.queryByText('Cần hướng dẫn viên')).toBeNull();
    expect(screen.getByText('Xem chi tiết')).toBeTruthy();
    expect(screen.queryByText('Nhẹ')).toBeNull();
    expect(screen.queryByText('Cần tải trước')).toBeNull();
  });

  it('thời gian hiện gọn, trình đọc màn hình vẫn có câu đầy đủ', () => {
    renderCard({ durationMin: 105, timeTags: ['TIME_VUA'] });
    expect(screen.getByText("1h45'")).toBeTruthy();
    expect(screen.getByText(/105 phút/).className).toContain('visually-hidden');
  });
});
