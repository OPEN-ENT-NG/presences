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

/** Found by its type: its temporary id may have been replaced since. */
export const withAbsenceReason =
  (reasonId: number | null) => (events: RegisterEvent[]) =>
    events.map((event) =>
      event.type_id === EventType.ABSENCE
        ? { ...event, reason_id: reasonId }
        : event,
    );

/**
 * `absenceId`: the absence seen when the student is marked present, or the
 * absence whose reason changes.
 */
export type AbsenceChange =
  | { absent: true; reasonId: number | null; absenceId?: undefined }
  | { absent: true; reasonId: number | null; absenceId: number }
  | { absent: false; absenceId: number };
