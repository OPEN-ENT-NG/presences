import { useTranslation } from 'react-i18next';
import { RegisterStudent } from '~/models/register';

interface PresenceSelectorProps {
  student: Pick<RegisterStudent, 'id' | 'name'>;
  absent: boolean;
  onChange: (absent: boolean) => void;
}

const OPTIONS = [
  { key: 'present', absent: false },
  { key: 'absent', absent: true },
] as const;

/**
 * Present or absent, as a radio group: one choice at a time, the arrow keys
 * move it.
 */
export const PresenceSelector = ({
  student,
  absent,
  onChange,
}: PresenceSelectorProps) => {
  const { t } = useTranslation('presences');

  return (
    <div
      role="radiogroup"
      aria-label={t('presences.register.presence.student', {
        name: student.name,
      })}
      className="presence-selector"
    >
      {OPTIONS.map((option) => (
        <label
          key={option.key}
          className={`presence-selector__option presence-selector__option--${option.key}`}
        >
          <input
            type="radio"
            name={`presence-${student.id}`}
            className="presence-selector__input"
            checked={absent === option.absent}
            onChange={() => onChange(option.absent)}
            data-testid={`presences-radio-${option.key}-${student.id}`}
          />
          {t(`presences.register.presence.${option.key}`)}
        </label>
      ))}
    </div>
  );
};
