import { Register, RegisterEvent } from '~/models/register';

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
