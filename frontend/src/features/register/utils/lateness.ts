import { EventType, RegisterStudent } from '~/models/register';

/** The lateness of the student on the register, if any. */
export const latenessOf = (student: RegisterStudent) =>
  student.events.find((event) => event.type_id === EventType.LATENESS);
