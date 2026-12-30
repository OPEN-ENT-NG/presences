import { useTranslation } from 'react-i18next';
import './AbsenceSelector.css';
import { RegisterStudent } from '~/models/register';

interface AbsenceSelectorProps {
  student: Pick<RegisterStudent, 'id' | 'name'>;
  absent: boolean;
  onChange: (absent: boolean) => void;
  onAbsentClickAgain: () => void;
}

const OPTIONS = [
  { key: 'present', absent: false },
  { key: 'absent', absent: true },
] as const;

/**
 * Present or absent, as a radio group: one choice at a time, the arrow keys
 * move it.
 */
export const AbsenceSelector = ({
  student,
  absent,
  onChange,
  onAbsentClickAgain,
}: AbsenceSelectorProps) => {
  const { t } = useTranslation('presences');

  return (
    <div
      role="radiogroup"
      aria-label={t('presences.register.presence.student', {
        name: student.name,
      })}
      className="absence-selector"
    >
      {OPTIONS.map((option) => {
        const label = t(`presences.register.presence.${option.key}`);
        return (
          <label
            key={option.key}
            className={`absence-selector__option absence-selector__option--${option.key}`}
          >
            <input
              type="radio"
              name={`absence-${student.id}`}
              className="absence-selector__input"
              checked={absent === option.absent}
              onChange={() => onChange(option.absent)}
              // A checked radio fires no change event when clicked again
              onClick={() => {
                if (option.absent && absent) onAbsentClickAgain();
              }}
              // Chrome fires no click event either when the key is pressed
              onKeyDown={(event) => {
                if (!option.absent || !absent) return;
                if (event.key !== ' ' && event.key !== 'Enter') return;
                event.preventDefault();
                onAbsentClickAgain();
              }}
              data-testid={`presences-radio-${option.key}-${student.id}`}
            />
            <span className="absence-selector__label" data-text={label}>
              {label}
            </span>
          </label>
        );
      })}
    </div>
  );
};
