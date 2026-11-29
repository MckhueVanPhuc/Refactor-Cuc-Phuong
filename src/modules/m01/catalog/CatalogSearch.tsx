// Ô tìm kiếm của danh mục (SCR-M01-001 E-24; spec-M01 v3.4 FR-M01-015; design-system §5.2 "Ô tìm kiếm"). Lọc ngay khi
// gõ; nút × xóa từ khóa và trả focus về ô. Enter chỉ đóng bàn phím, không gửi đi đâu.
import { useId, useRef, type RefObject } from 'react';
import { TintIcon } from '../../../shared/ui/Icon';
import { useM01Messages } from '../i18n/useM01Messages';
import styles from './CatalogSearch.module.css';

export function CatalogSearch({
  query,
  onQueryChange,
  inputRef,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const messages = useM01Messages().search;
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  const inputId = useId();

  return (
    <form
      className={styles.field}
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        ref.current?.blur();
      }}
    >
      <label className="visually-hidden" htmlFor={inputId}>
        {messages.label}
      </label>
      <TintIcon name="search" className={styles.icon} />
      <input
        ref={ref}
        id={inputId}
        className={styles.input}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={messages.placeholder}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {query !== '' && (
        <button
          type="button"
          className={styles.clear}
          aria-label={messages.clear}
          onClick={() => {
            onQueryChange('');
            ref.current?.focus();
          }}
        >
          <TintIcon name="close" />
        </button>
      )}
    </form>
  );
}
