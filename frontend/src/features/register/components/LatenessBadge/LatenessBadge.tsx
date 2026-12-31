import { Badge } from '@edifice.io/react';
import { RefObject, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { RegisterEvent } from '~/models/register';
import { arrivalTimeOf } from '../../utils/lateness';
import './LatenessBadge.css';

interface LatenessBadgeProps {
  studentId: string;
  lateness: RegisterEvent;
  onClick: () => void;
  /** Its button gets the focus if the badge disappears while it has it. */
  actionsRef: RefObject<HTMLElement>;
}

/** The arrival time of a late student, never the reason. */
export const LatenessBadge = ({
  studentId,
  lateness,
  onClick,
  actionsRef,
}: LatenessBadgeProps) => {
  const { t } = useTranslation('presences');
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The lateness is removed from the modal, which gave the focus back here
  useLayoutEffect(() => {
    const button = buttonRef.current;
    return () => {
      if (button && document.activeElement === button) {
        // Read when the badge disappears: not attached yet when it is mounted
        // eslint-disable-next-line react-hooks/exhaustive-deps
        actionsRef.current?.querySelector('button')?.focus();
      }
    };
  }, [actionsRef]);

  return (
    <div className="lateness-badge">
      <button
        ref={buttonRef}
        type="button"
        className="lateness-badge__button"
        title={t('presences.register.lateness.edit')}
        onClick={onClick}
        data-testid={`presences-button-arrival-${studentId}`}
      >
        <Badge variant={{ type: 'status', level: 'info' }}>
          {t('presences.register.lateness.arrival', {
            time: arrivalTimeOf(lateness),
          })}
        </Badge>
      </button>
    </div>
  );
};
