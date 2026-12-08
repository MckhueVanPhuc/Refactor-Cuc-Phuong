// Khối Cảnh báo an toàn của SCR-M01-003 (E-SCR-M01-003-12; mẫu chủ dự án duyệt 2026-12-07):
// khung kem viền vàng, huy hiệu tam giác có tia sáng + nhãn viên thuốc, lá góc và bóng đồi mờ trang trí.
// Nội dung `warning` là một chuỗi văn bản duy nhất từ DB (không tự sinh hay thay thế emoji); chỉ khi dòng trong chuỗi
// đã có sẵn emoji do người quản trị gõ ở đầu dòng thì căn lề treo để dòng chữ dài xuống hàng thẳng lề.
import { useId } from 'react';
import styles from './SafetyWarningCard.module.css';

export type SafetyLine = { leadingEmoji?: string; text: string };

const USER_TYPED_LEADING_EMOJI =
  /^(\s*)((?:[\p{Extended_Pictographic}\p{Emoji_Presentation}](?:\uFE0F|\uFE0E|\u20E3|[\u{1F3FB}-\u{1F3FF}]|\u200D[\p{Emoji}\p{Extended_Pictographic}])*)+)\s+(.+)$/u;

/** Giữ nguyên nội dung gốc; chỉ tách phần emoji đã có sẵn ở đầu dòng (nếu người nhập tự gõ) để căn lề chữ. */
export function splitLeadingEmojiLines(raw: string): { hasLeadingEmoji: boolean; lines: SafetyLine[] } {
  const rawLines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
  let hasLeadingEmoji = false;
  const lines = rawLines.map((line) => {
    const match = USER_TYPED_LEADING_EMOJI.exec(line);
    if (!match) return { text: line.trim() };
    hasLeadingEmoji = true;
    return { leadingEmoji: match[2]!, text: match[3]!.trim() };
  });
  return { hasLeadingEmoji, lines };
}

export function SafetyWarningCard({ title, warning }: { title: string; warning: string }) {
  const titleId = useId();
  const { hasLeadingEmoji, lines } = splitLeadingEmojiLines(warning);

  return (
    <section className={styles.card} role="note" aria-labelledby={titleId}>
      <span className={styles.decorHills} aria-hidden="true" />
      <span className={styles.decorLeafTop} aria-hidden="true" />
      <span className={styles.decorLeafBottom} aria-hidden="true" />
      <header className={styles.header}>
        <span className={styles.badgeIcon} aria-hidden="true" />
        <h2 className={styles.title} id={titleId}>
          {title}
        </h2>
      </header>
      {!hasLeadingEmoji ? (
        <p className={styles.plainText}>{warning}</p>
      ) : (
        <div className={styles.textFlow}>
          {lines.map((line, index) =>
            line.leadingEmoji ? (
              <p className={styles.hangingLine} key={index}>
                <span className={styles.leadingEmoji}>{`${line.leadingEmoji} `}</span>
                <span className={styles.lineBody}>{line.text}</span>
              </p>
            ) : (
              <p className={styles.plainLine} key={index}>
                {line.text}
              </p>
            ),
          )}
        </div>
      )}
    </section>
  );
}
