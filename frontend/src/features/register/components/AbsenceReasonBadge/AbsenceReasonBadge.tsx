import { Badge } from '@edifice.io/react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MULTIPLE_REASONS_ID } from '~/models/reason';
import { RegisterEvent } from '~/models/register';
import { absenceReasonsQueryOptions } from '~/services/queries/reason';
import './AbsenceReasonBadge.css';

interface AbsenceReasonBadgeProps {
  studentId: string;
  structureId: string;
  absence: RegisterEvent;
}

/** The reason of an absence, or that it has none. */
export const AbsenceReasonBadge = ({
  studentId,
  structureId,
  absence,
}: AbsenceReasonBadgeProps) => {
  const { t } = useTranslation('presences');
  // "Multiple reasons": no reason for a single absence, like in the back
  const reasonId =
    absence.reason_id === MULTIPLE_REASONS_ID ? null : absence.reason_id;
  // Also the hidden reasons: an absence keeps the reason it was given
  const { data: reason } = useQuery({
    ...absenceReasonsQueryOptions(structureId),
    select: (reasons) => reasons.find(({ id }) => id === reasonId),
  });

  // Unknown reason (loading, or the reasons cannot be read): show nothing
  // rather than an absence without reason
  if (reasonId !== null && !reason) return null;

  // The label of a system reason (negative id) is an i18n key
  const label = reason
    ? t('presences.register.absence.reason.label', {
        reason: reason.id < 0 ? t(reason.label) : reason.label,
      })
    : t('presences.register.absence.reason.none');

  return (
    <div className="absence-reason">
      <Badge
        variant={{ type: 'status', level: 'danger' }}
        className="absence-reason__badge"
        title={label}
        data-testid={`presences-badge-absence-reason-${studentId}`}
      >
        {label}
      </Badge>
    </div>
  );
};
