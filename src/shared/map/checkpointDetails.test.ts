// Kiểm tra dữ liệu giới thiệu tĩnh song ngữ của Park Map (specs/015-park-map/refactor-plan.md).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAPPED_CHECKPOINTS, PARK_CHECKPOINTS } from './checkpoints';
import { CHECKPOINT_DETAILS, checkpointDetailSchema, FEATURED_CHECKPOINT_IDS, getCheckpointDetail } from './checkpointDetails';

const root = process.cwd();
const knownIds = new Set(PARK_CHECKPOINTS.map((point) => point.checkpointId));

describe('CHECKPOINT_DETAILS', () => {
  it('mọi khóa đều khớp chính xác checkpointId của PARK_CHECKPOINTS', () => {
    for (const id of Object.keys(CHECKPOINT_DETAILS)) {
      expect(knownIds.has(id)).toBe(true);
    }
  });

  it('toàn bộ 15 điểm dừng có tọa độ (gồm 3 điểm mẫu) đều có đầy đủ nội dung song ngữ VI/EN hợp lệ', () => {
    for (const id of FEATURED_CHECKPOINT_IDS) {
      expect(getCheckpointDetail(id)).toBeDefined();
    }
    for (const point of MAPPED_CHECKPOINTS) {
      const detail = getCheckpointDetail(point.checkpointId);
      expect(detail, `Thiếu nội dung cho ${point.name.vi}`).toBeDefined();
      expect(() => checkpointDetailSchema.parse(detail)).not.toThrow();
      expect(detail!.paragraphs.length).toBeGreaterThan(0);
    }
  });

  it('mọi đường dẫn ảnh .webp đã khai báo (nếu có) đều tồn tại trên đĩa dưới assets/map/', () => {
    for (const detail of Object.values(CHECKPOINT_DETAILS)) {
      const paths = [...(detail.thumbnail ? [detail.thumbnail] : []), ...(detail.images ?? [])];
      for (const assetUrl of paths) {
        const filePath = join(root, assetUrl.replace(/^\//, ''));
        expect(existsSync(filePath), `Thiếu file ảnh ${assetUrl}`).toBe(true);
      }
    }
  });
});
