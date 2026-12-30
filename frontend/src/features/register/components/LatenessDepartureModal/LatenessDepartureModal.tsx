import {
  ButtonBeta as Button,
  FormControl,
  Label,
  ModalBeta,
  Select,
  Switch,
  TimePicker,
} from '@edifice.io/react';
import { IconClockAlert } from '@edifice.io/react/icons';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useRestoreFocus } from '~/hooks/useRestoreFocus';
import { RegisterStudent } from '~/models/register';
import { latenessReasonsQueryOptions } from '~/services/queries/reason';
import { useStudentLateness } from '../../hooks/useStudentLateness';
import { absenceOf } from '../../utils/absence';
import { arrivalTimeOf, latenessOf } from '../../utils/lateness';
import { EventCard } from '../EventCard/EventCard';
import './LatenessDepartureModal.css';

const NO_REASON = 'none';

interface LatenessDepartureModalProps {
  registerId: number;
  structureId: string;
  student: RegisterStudent;
  subtitle: string;
  onClose: () => void;
}

/**
 * Lateness of a student, open as long as it is rendered. The departure section
 * comes with its own user story.
 */
export const LatenessDepartureModal = ({
  registerId,
  structureId,
  student,
  subtitle,
  onClose,
}: LatenessDepartureModalProps) => {
  const { t } = useTranslation('presences');
  const { mutate } = useStudentLateness(registerId, student.id);
  const reasons = useQuery(latenessReasonsQueryOptions(structureId));
  const lateness = latenessOf(student);
  const absence = absenceOf(student);
  const [isLate, setIsLate] = useState(true);
  const [arrivalTime, setArrivalTime] = useState(
    lateness && arrivalTimeOf(lateness),
  );
  // Undefined until a reason, or none, is chosen
  const [reasonId, setReasonId] = useState(lateness?.reason_id);
  const timeFieldId = useId();
  const reasonFieldId = useId();
  useRestoreFocus(true);

  const reasonOptions = [
    { value: NO_REASON, label: t('presences.absence.no.reason') },
    ...(reasons.data ?? [])
      .filter(({ id, hidden }) => !hidden || id === lateness?.reason_id)
      .map(({ id, label }) => ({ value: String(id), label })),
  ];
  const selectedReason =
    reasonId === undefined
      ? undefined
      : reasonOptions.find(
          ({ value }) => value === String(reasonId ?? NO_REASON),
        );

  const canConfirm = isLate ? !!arrivalTime : !!lateness;

  const confirm = () => {
    if (!isLate) {
      if (lateness) mutate({ late: false, latenessId: lateness.id });
    } else if (arrivalTime) {
      const isUnchanged =
        lateness &&
        !absence &&
        arrivalTimeOf(lateness) === arrivalTime &&
        lateness.reason_id === (reasonId ?? null);
      // Nothing to save: each edition notifies the parents
      if (!isUnchanged) {
        mutate({
          late: true,
          arrivalTime,
          reasonId: reasonId ?? null,
          latenessId: lateness?.id,
          absenceId: absence?.id,
        });
      }
    }
    onClose();
  };

  // Rendered from a student row: the portal takes the dialog out of the list
  return createPortal(
    <ModalBeta
      id="presences-lateness-departure-modal"
      data-testid="presences-modal-lateness-departure"
      size="m"
      isOpen
      onModalClose={onClose}
    >
      <ModalBeta.Header onModalClose={onClose} subtitle={subtitle}>
        {t(
          lateness
            ? 'presences.register.lateness.departure.edit'
            : 'presences.register.lateness.departure.add',
        )}
      </ModalBeta.Header>
      <ModalBeta.Body className="lateness-departure-modal">
        <EventCard
          variant="lateness"
          icon={<IconClockAlert width={24} height={24} />}
          title={t('presences.register.lateness.student', {
            name: student.name,
          })}
          action={
            <Switch
              checked={isLate}
              onChange={({ target }) => setIsLate(target.checked)}
              aria-label={t('presences.register.lateness.student', {
                name: student.name,
              })}
              data-testid="presences-input-lateness"
            />
          }
        >
          {isLate && (
            <>
              <FormControl
                id={timeFieldId}
                isRequired
                className="lateness-departure-modal__field"
              >
                <Label>{t('presences.register.lateness.arrival.time')}</Label>
                <TimePicker
                  id={timeFieldId}
                  value={arrivalTime}
                  onChange={setArrivalTime}
                  aria-required
                  data-testid="presences-input-arrival-time"
                />
              </FormControl>
              {!reasons.isError && (
                <FormControl
                  id={reasonFieldId}
                  role="group"
                  aria-label={t('presences.lateness.reason')}
                  className="lateness-departure-modal__field"
                >
                  <Label>{t('presences.lateness.reason')}</Label>
                  <Select
                    block
                    options={reasonOptions}
                    selectedValue={selectedReason}
                    placeholderOption={t(
                      'presences.register.absence.reason.placeholder',
                    )}
                    onValueChange={(option) => {
                      const value =
                        typeof option === 'string' ? option : option.value;
                      setReasonId(value === NO_REASON ? null : Number(value));
                    }}
                  />
                </FormControl>
              )}
            </>
          )}
        </EventCard>
      </ModalBeta.Body>
      <ModalBeta.Footer>
        <Button
          type="button"
          variant="ghost"
          color="tertiary"
          onClick={onClose}
          data-testid="presences-button-cancel-lateness"
        >
          {t('presences.collective.absences.form.cancel')}
        </Button>
        <Button
          type="button"
          disabled={!canConfirm}
          onClick={confirm}
          data-testid="presences-button-confirm-lateness"
        >
          {t('presences.collective.absences.form.submit')}
        </Button>
      </ModalBeta.Footer>
    </ModalBeta>,
    document.body,
  );
};
