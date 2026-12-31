import {
  EventType,
  Register,
  RegisterEvent,
  RegisterStudent,
} from '~/models/register';
import { readRegisterStart } from './registerStart';

/** The lateness of the student on the register, if any. */
export const latenessOf = (student: RegisterStudent) =>
  student.events.find((event) => event.type_id === EventType.LATENESS);

/** The arrival time (`HH:mm`) of a lateness: the end of its event. */
export const arrivalTimeOf = (lateness: RegisterEvent) =>
  lateness.end_date.slice(11, 16);

/** The end of a lateness: the arrival time (`HH:mm`) on the register day. */
export const arrivalDateOf = (register: Register, arrivalTime: string) =>
  `${readRegisterStart(register.start_date).day}T${arrivalTime}:00`;

/**
 * The events once the lateness is recorded, in place of the previous one (its
 * id and its comment are kept) and of the absence. The departure stays.
 */
export const setLateness =
  (lateness: RegisterEvent) => (events: RegisterEvent[]) => {
    const previous = events.find(
      ({ type_id }) => type_id === EventType.LATENESS,
    );
    const { end_date, reason_id } = lateness;
    return [
      ...events.filter(
        ({ type_id }) =>
          type_id !== EventType.ABSENCE && type_id !== EventType.LATENESS,
      ),
      previous ? { ...previous, end_date, reason_id } : lateness,
    ];
  };

/** The events once the lateness is removed. */
export const removeLateness = (events: RegisterEvent[]) =>
  events.filter(({ type_id }) => type_id !== EventType.LATENESS);

/**
 * `latenessId`: the lateness to edit or remove; `absenceId`: the absence the
 * lateness replaces.
 */
export type LatenessChange =
  | {
      late: true;
      arrivalTime: string;
      reasonId: number | null;
      latenessId?: number;
      absenceId?: number;
    }
  | { late: false; latenessId: number };
