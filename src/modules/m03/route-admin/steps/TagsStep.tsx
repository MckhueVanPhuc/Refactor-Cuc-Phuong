// Bước 3 "Nhãn gợi ý tuyến" (tasks T111; tên bước đổi 2026-11-28): nhãn nhóm, nhãn trải nghiệm, nhãn hướng dẫn viên (spec-M03 v3.8);
// nhãn thời gian chỉ đọc, suy từ thời lượng (BR-M03-C11, C12). Hướng dẫn viên chọn đúng một (CHG-GUIDE-2026-11-30-02, spec-M03 v3.9).
import { Checkbox } from '../../../../shared/ui/Checkbox';
import { RadioGroup } from '../../../../shared/ui/RadioGroup';
import type { ExperienceTag, GroupTag, GuideTag } from '../../contracts/adminDtos';
import { DISPLAY_NAMES, GUIDE_CHOICE_LABELS } from '../../messages/displayNames';
import { FIELD_LABELS } from '../../messages/fieldLabels';
import { HINTS } from '../../messages/hints';
import { timeTagName } from '../../validation/routeDerived';
import { parseNumber } from '../routeForm';
import type { StepProps } from './shared';
import styles from './steps.module.css';

function TagGroup<T extends string>({
  fieldKey,
  legend,
  names,
  selected,
  onChange,
  error,
  readOnly,
  hint,
}: {
  fieldKey: string;
  legend: string;
  names: Record<T, string>;
  selected: readonly T[];
  onChange: (tags: T[]) => void;
  error: string | undefined;
  readOnly: boolean;
  hint?: string;
}) {
  const hintId = `${fieldKey}-hint`;
  return (
    <fieldset
      className={styles.group}
      data-field-key={fieldKey}
      tabIndex={-1}
      {...(hint ? { 'aria-describedby': hintId } : {})}
    >
      <legend className={styles.groupLabel}>{legend}</legend>
      {hint ? (
        <p id={hintId} className={styles.derived}>
          {hint}
        </p>
      ) : null}
      <div className={styles.tags}>
        {(Object.entries(names) as [T, string][]).map(([tag, name]) => (
          <Checkbox
            key={tag}
            label={name}
            checked={selected.includes(tag)}
            disabled={readOnly}
            // Một nhóm là tập phân biệt: một giá trị không chọn được hai lần (BR-M03-C12)
            onChange={(checked) => onChange(checked ? [...selected, tag] : selected.filter((other) => other !== tag))}
          />
        ))}
      </div>
      {error ? <p className={styles.error}>Lỗi: {error}</p> : null}
    </fieldset>
  );
}

export function TagsStep({ form, update, errorFor, readOnly }: StepProps) {
  return (
    <>
      <TagGroup<GroupTag>
        fieldKey="groupTags"
        legend={FIELD_LABELS.ROUTE.groupTags}
        names={DISPLAY_NAMES.groupTag}
        selected={form.groupTags}
        onChange={(groupTags) => update((current) => ({ ...current, groupTags }))}
        error={errorFor('groupTags')}
        readOnly={readOnly}
      />
      <TagGroup<ExperienceTag>
        fieldKey="experienceTags"
        legend={FIELD_LABELS.ROUTE.experienceTags}
        names={DISPLAY_NAMES.experienceTag}
        selected={form.experienceTags}
        onChange={(experienceTags) => update((current) => ({ ...current, experienceTags }))}
        error={errorFor('experienceTags')}
        readOnly={readOnly}
      />
      {/* Hai ý loại trừ nhau: chọn một. Tuyến còn mang cả hai (migration CHG-REC) hiện chưa chọn, kèm lời nhắc chọn lại */}
      <div className={styles.group} data-field-key="guideTags" tabIndex={-1}>
        <RadioGroup<GuideTag>
          legend={FIELD_LABELS.ROUTE.guideTags}
          value={form.guideTags.length === 1 ? form.guideTags[0]! : ''}
          options={(Object.entries(GUIDE_CHOICE_LABELS) as [GuideTag, string][]).map(([value, label]) => ({ value, label }))}
          onChange={(tag) => update((current) => ({ ...current, guideTags: [tag] }))}
          hint={form.guideTags.length > 1 ? `${HINTS.guideTags} Tuyến này đang mang cả hai, hãy chọn lại một.` : HINTS.guideTags}
          error={errorFor('guideTags')}
          disabled={readOnly}
        />
      </div>
      <p className={styles.derived}>Nhãn thời gian: {timeTagName(parseNumber(form.durationMin))}</p>
    </>
  );
}
