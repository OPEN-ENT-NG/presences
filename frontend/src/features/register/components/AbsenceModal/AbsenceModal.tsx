import {
  ButtonBeta as Button,
  FormControl,
  Label,
  ModalBeta,
  Select,
} from '@edifice.io/react';
import { IconError } from '@edifice.io/react/icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RegisterEvent, RegisterStudent } from '~/models/register';
import { absenceReasonsQueryOptions } from '~/services/queries/reason';
import { useAbsenceModal } from '~/store/absenceModal';
import { useStudentAbsence } from '../../hooks/useStudentAbsence';
import { absenceOf } from '../../utils/absence';
import { EventCard } from '../EventCard/EventCard';
import './AbsenceModal.css';

interface AbsenceFormValues {
  reasonId: number | null;
}

interface AbsenceModalProps {
  registerId: number;
  structureId: string;
  students: RegisterStudent[];
  subtitle: string;
}

export const AbsenceModal = ({
  registerId,
  structureId,
  students,
  subtitle,
}: AbsenceModalProps) => {
  const { studentId, close } = useAbsenceModal();
  const student = students.find(({ id }) => id === studentId);
  const isOpen = !!student;

  useEffect(() => close, [close]);
  useRestoreFocus(isOpen);

  if (!student) return null;
  const absence = absenceOf(student);

  return (
    <ModalBeta
      id="presences-absence-modal"
      data-testid="presences-modal-absence"
      size="m"
      isOpen={isOpen}
      onModalClose={close}
    >
      <AbsenceForm
        registerId={registerId}
        structureId={structureId}
        student={student}
        subtitle={subtitle}
        absence={absence}
        initialValues={{ reasonId: absence?.reason_id ?? null }}
        onClose={close}
      />
    </ModalBeta>
  );
};

const useRestoreFocus = (isOpen: boolean) => {
  useLayoutEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement;
    return () => {
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [isOpen]);
};

interface AbsenceFormProps {
  registerId: number;
  structureId: string;
  student: RegisterStudent;
  subtitle: string;
  absence: RegisterEvent | undefined;
  initialValues: AbsenceFormValues;
  onClose: () => void;
}

const AbsenceForm = ({
  registerId,
  structureId,
  student,
  subtitle,
  absence,
  initialValues,
  onClose,
}: AbsenceFormProps) => {
  const { t } = useTranslation('presences');
  const { mutate } = useStudentAbsence(registerId, student.id);
  const reasons = useQuery(absenceReasonsQueryOptions(structureId));
  const [reasonId, setReasonId] = useState(initialValues.reasonId);
  const reasonFieldId = useId();

  const options = (reasons.data ?? []).map(({ id, label }) => ({
    value: String(id),
    label,
  }));
  const selectedReason = options.find(
    ({ value }) => value === String(reasonId),
  );

  const confirm = () => {
    if (!absence) mutate({ absent: true, reasonId });
    else if (reasonId !== absence.reason_id) {
      mutate({ absent: true, absenceId: absence.id, reasonId });
    }
    onClose();
  };

  return (
    <>
      <ModalBeta.Header onModalClose={onClose} subtitle={subtitle}>
        {t(
          absence
            ? 'presences.register.absence.edit'
            : 'presences.register.absence.add',
        )}
      </ModalBeta.Header>
      <ModalBeta.Body className="absence-modal">
        <EventCard
          variant="absence"
          icon={<IconError width={24} height={24} />}
          title={t('presences.register.absence.student', {
            name: student.name,
          })}
        >
          {!reasons.isError && (
            <FormControl
              id={reasonFieldId}
              role="group"
              aria-label={t('presences.absence.reason.this')}
              className="absence-modal__field"
            >
              <Label>{t('presences.absence.reason.this')}</Label>
              <Select
                block
                options={options}
                selectedValue={selectedReason}
                placeholderOption={t(
                  'presences.register.absence.reason.placeholder',
                )}
                onValueChange={(value) =>
                  setReasonId(
                    Number(typeof value === 'string' ? value : value.value),
                  )
                }
              />
            </FormControl>
          )}
        </EventCard>
      </ModalBeta.Body>
      <ModalBeta.Footer>
        <Button
          type="button"
          variant="ghost"
          color="tertiary"
          onClick={onClose}
          data-testid="presences-button-cancel-absence"
        >
          {t('presences.collective.absences.form.cancel')}
        </Button>
        <Button
          type="button"
          onClick={confirm}
          data-testid="presences-button-confirm-absence"
        >
          {t('presences.collective.absences.form.submit')}
        </Button>
      </ModalBeta.Footer>
    </>
  );
};
