import {
  ButtonBeta as Button,
  FormControl,
  Label,
  ModalBeta,
  Select,
  TextArea,
} from '@edifice.io/react';
import { IconError } from '@edifice.io/react/icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RegisterStudent } from '~/models/register';
import { absenceReasonsQueryOptions } from '~/services/queries/reason';
import { useAbsenceModal } from '~/store/absenceModal';
import { useStudentAbsence } from '../../hooks/useStudentAbsence';
import { remarkOf, remarkOperation } from '../../utils/remark';
import { EventCard } from '../EventCard/EventCard';
import './AbsenceModal.css';

const REMARK_MAX_LENGTH = 400;

interface AbsenceFormValues {
  reasonId: number | null;
  remark: string;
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
        initialValues={{ reasonId: null, remark: '' }}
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
  initialValues: AbsenceFormValues;
  onClose: () => void;
}

const AbsenceForm = ({
  registerId,
  structureId,
  student,
  subtitle,
  initialValues,
  onClose,
}: AbsenceFormProps) => {
  const { t } = useTranslation('presences');
  const { mutate } = useStudentAbsence(registerId, student.id);
  const reasons = useQuery(absenceReasonsQueryOptions(structureId));
  const [reasonId, setReasonId] = useState(initialValues.reasonId);
  const [remark, setRemark] = useState(initialValues.remark);
  const reasonLabelId = useId();

  const options = (reasons.data ?? []).map(({ id, label }) => ({
    value: String(id),
    label,
  }));
  const selectedReason = options.find(
    ({ value }) => value === String(reasonId),
  );

  const confirm = () => {
    mutate({
      absent: true,
      reasonId,
      remark: remarkOperation(remarkOf(student), remark),
    });
    onClose();
  };

  return (
    <>
      <ModalBeta.Header onModalClose={onClose} subtitle={subtitle}>
        {t('presences.register.absence.add')}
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
            <div
              role="group"
              aria-labelledby={reasonLabelId}
              className="absence-modal__field"
            >
              <span id={reasonLabelId} className="input-label">
                {t('presences.absence.reason.this')}
              </span>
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
            </div>
          )}
        </EventCard>
        <FormControl
          id="presences-absence-remark"
          className="absence-modal__field"
        >
          <Label>{t('presences.register.event_type.remark')}</Label>
          <TextArea
            size="md"
            height="sm"
            rows={3}
            maxLength={REMARK_MAX_LENGTH}
            showCounter
            placeholder={t('presences.register.remark.placeholder')}
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
            data-testid="presences-textarea-remark"
          />
        </FormControl>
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
