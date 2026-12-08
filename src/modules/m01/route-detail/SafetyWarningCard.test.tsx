import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SafetyWarningCard, splitLeadingEmojiLines } from './SafetyWarningCard';

describe('splitLeadingEmojiLines', () => {
  it('chỉ tách phần emoji sẵn có ở đầu dòng do người quản trị tự gõ', () => {
    const raw = [
      '📷 Turn off your flash when photographing animals.',
      '🦟 Expect mosquitoes and leeches in the botanical garden.',
      '⚠️ Stone steps are slippery after rain.',
      '🗑️ Do not litter or break branches.',
    ].join('\n');

    expect(splitLeadingEmojiLines(raw)).toEqual({
      hasLeadingEmoji: true,
      lines: [
        { leadingEmoji: '📷', text: 'Turn off your flash when photographing animals.' },
        { leadingEmoji: '🦟', text: 'Expect mosquitoes and leeches in the botanical garden.' },
        { leadingEmoji: '⚠️', text: 'Stone steps are slippery after rain.' },
        { leadingEmoji: '🗑️', text: 'Do not litter or break branches.' },
      ],
    });
  });

  it('văn bản không có emoji thì giữ nguyên, không tự thêm emoji hay tách nhầm số thứ tự', () => {
    expect(splitLeadingEmojiLines('Cẩn thận bậc đá trơn.\n1. Không rời đường mòn')).toEqual({
      hasLeadingEmoji: false,
      lines: [{ text: 'Cẩn thận bậc đá trơn.' }, { text: '1. Không rời đường mòn' }],
    });
  });
});

describe('SafetyWarningCard', () => {
  it('văn bản thuần nhiều dòng render nguyên một đoạn pre-line, không tự tạo emoji', () => {
    const raw = 'Cẩn thận trơn trượt sau mưa.\nKhông đi vào khu vực cấm.';
    render(<SafetyWarningCard title="Cảnh báo an toàn" warning={raw} />);
    const note = screen.getByRole('note', { name: 'Cảnh báo an toàn' });
    expect(note.querySelectorAll('p')).toHaveLength(1);
    expect(note.querySelector('p')?.textContent).toBe(raw);
  });

  it('văn bản có emoji do người dùng gõ sẵn giữ nguyên đúng chuỗi gốc và căn lề treo', () => {
    render(
      <SafetyWarningCard
        title="Safety warning"
        warning={'📷 Turn off your flash.\n🚶 Do not leave the visitor paths.'}
      />,
    );
    const note = screen.getByRole('note', { name: 'Safety warning' });
    expect(within(note).getByText('Turn off your flash.')).toBeTruthy();
    expect(within(note).getByText('Do not leave the visitor paths.')).toBeTruthy();
    const paragraphs = [...note.querySelectorAll('p')].map((p) => p.textContent);
    expect(paragraphs).toEqual(['📷 Turn off your flash.', '🚶 Do not leave the visitor paths.']);
  });
});
