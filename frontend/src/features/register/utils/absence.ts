import { RemarkOperation } from './remark';
import {
  EventType,
  Register,
  RegisterEvent,
  RegisterStudent,
} from '~/models/register';

/** The absence of the student on the register, if any. */
export const absenceOf = (student: RegisterStudent) =>
  student.events.find((event) => event.type_id === EventType.ABSENCE);

/** The register with the events of one student replaced. */
export const withStudentEvents = (
  register: Register,
  studentId: string,
  update: (events: RegisterEvent[]) => RegisterEvent[],
): Register => ({
  ...register,
  students: register.students.map((student) =>
    student.id === studentId
      ? { ...student, events: update(student.events) }
      : student,
  ),
});

/**
 * The events once the absence is added: like the back, it deletes the
 * lateness and the departure of the student.
 */
export const addAbsence =
  (absence: RegisterEvent) => (events: RegisterEvent[]) => [
    ...events.filter(
      ({ type_id }) =>
        type_id !== EventType.ABSENCE &&
        type_id !== EventType.LATENESS &&
        type_id !== EventType.DEPARTURE,
    ),
    absence,
  ];

/** The events once the absence is removed. */
export const removeAbsence = (events: RegisterEvent[]) =>
  events.filter(({ type_id }) => type_id !== EventType.ABSENCE);

/** The ids are the ones seen when the student is marked present. */
export type PresenceChange =
  | { absent: true; reasonId: number | null; remark: RemarkOperation }
  | { absent: false; absenceId: number; remarkId?: number };
