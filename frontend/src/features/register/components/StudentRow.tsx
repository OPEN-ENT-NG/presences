import { Avatar, useDirectory } from '@edifice.io/react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import forgoingError from '~/assets/icons/forgoing-error.svg';
import { RegisterStudent } from '~/models/register';
import { useStudentAbsence } from '../hooks/useStudentAbsence';
import { absenceOf } from '../utils/absence';
import { latenessOf } from '../utils/lateness';
import { AbsenceReasonBadge } from './AbsenceReasonBadge/AbsenceReasonBadge';
import { AbsenceSelector } from './AbsenceSelector/AbsenceSelector';
import { LatenessBadge } from './LatenessBadge/LatenessBadge';
import { LatenessDepartureModal } from './LatenessDepartureModal/LatenessDepartureModal';
import { StudentActionsMenu } from './StudentActionsMenu/StudentActionsMenu';

interface StudentRowProps {
  registerId: number;
  structureId: string;
  student: RegisterStudent;
  /** Period and classes of the register, shown in the modals */
  modalSubtitle: string;
  onOpenAbsence: () => void;
}

export const StudentRow = ({
  registerId,
  structureId,
  student,
  modalSubtitle,
  onOpenAbsence,
}: StudentRowProps) => {
  const { t } = useTranslation('presences');
  const { mutate } = useStudentAbsence(registerId, student.id);
  const [isLatenessModalOpen, setIsLatenessModalOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const absence = absenceOf(student);
  const lateness = latenessOf(student);
  const { getAvatarURL } = useDirectory();
  const lastCourseAbsent = t('presences.register.last.course.absent');

  return (
    <li
      className="register-student"
      data-testid={`presences-row-student-${student.id}`}
    >
      <div className="register-student__identity">
        <Avatar
          className="register-student__avatar"
          alt=""
          src={getAvatarURL(student.id, 'user')}
          variant="circle"
          loading="lazy"
        />
        <span className="register-student__name">{student.name}</span>
        {student.last_course_absent && (
          <img
            className="register-student__last-absent"
            src={forgoingError}
            alt={lastCourseAbsent}
            title={lastCourseAbsent}
          />
        )}
      </div>
      {absence && (
        <AbsenceReasonBadge
          studentId={student.id}
          structureId={structureId}
          absence={absence}
          onClick={onOpenAbsence}
        />
      )}
      {lateness && (
        <LatenessBadge
          studentId={student.id}
          lateness={lateness}
          onClick={() => setIsLatenessModalOpen(true)}
          actionsRef={actionsRef}
        />
      )}
      <div ref={actionsRef} className="register-student__actions">
        <AbsenceSelector
          student={student}
          absent={!!absence}
          onChange={(absent) => {
            if (absent) onOpenAbsence();
            else if (absence) {
              mutate({ absent: false, absenceId: absence.id });
            }
          }}
          onAbsentClickAgain={onOpenAbsence}
        />
        <StudentActionsMenu
          student={student}
          onLatenessClick={() => setIsLatenessModalOpen(true)}
        />
      </div>
      {isLatenessModalOpen && (
        <LatenessDepartureModal
          registerId={registerId}
          structureId={structureId}
          student={student}
          subtitle={modalSubtitle}
          onClose={() => setIsLatenessModalOpen(false)}
        />
      )}
    </li>
  );
};
