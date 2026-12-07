import { Avatar, useDirectory } from '@edifice.io/react';
import { useTranslation } from 'react-i18next';
import forgoingError from '~/assets/icons/forgoing-error.svg';
import { RegisterStudent } from '~/models/register';
import { useAbsenceModal } from '~/store/absenceModal';
import { useStudentAbsence } from '../hooks/useStudentAbsence';
import { absenceOf } from '../utils/absence';
import { remarkOf } from '../utils/remark';
import { AbsenceSelector } from './AbsenceSelector/AbsenceSelector';

interface StudentRowProps {
  registerId: number;
  student: RegisterStudent;
}

export const StudentRow = ({ registerId, student }: StudentRowProps) => {
  const { t } = useTranslation('presences');
  const { mutate } = useStudentAbsence(registerId, student.id);
  const openAbsenceModal = useAbsenceModal((state) => state.open);
  const absence = absenceOf(student);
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
      <div className="register-student__actions">
        <AbsenceSelector
          student={student}
          absent={!!absence}
          onChange={(absent) => {
            if (absent) openAbsenceModal(student.id);
            else if (absence) {
              mutate({
                absent: false,
                absenceId: absence.id,
                remarkId: remarkOf(student)?.id,
              });
            }
          }}
        />
      </div>
    </li>
  );
};
