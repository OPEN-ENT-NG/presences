import { odeServices } from '@edifice.io/client';
import {
  AbsenceReasonChange,
  AbsenceToCreate,
  CreatedEvent,
  EventPayload,
  EventSlot,
  EventsReasonPayload,
  LatenessToSave,
} from '~/models/event';
import { EventType } from '~/models/register';
import { baseUrl } from '.';
import { checkHttpError } from './http';

const slotPayload = (
  { registerId, studentId, startDate, endDate }: EventSlot,
  type: EventType,
): EventPayload => ({
  register_id: registerId,
  student_id: studentId,
  type_id: type,
  start_date: startDate,
  end_date: endDate,
});

export const createEventService = () => {
  const createEvent = (payload: EventPayload) =>
    checkHttpError(
      odeServices.http().postJson<CreatedEvent>(`${baseUrl}/events`, payload),
    );

  return {
    /**
     * Mark a student absent on a register. The back also deletes the lateness
     * and the departure of the student on this register.
     */
    createAbsence({ reasonId, ...slot }: AbsenceToCreate) {
      return createEvent({
        ...slotPayload(slot, EventType.ABSENCE),
        reason_id: reasonId,
      });
    },

    /**
     * The back also changes the reason of the absence of the student over the
     * same period.
     */
    updateAbsenceReason({
      absenceId,
      reasonId,
      structureId,
      ...slot
    }: AbsenceReasonChange) {
      const payload: EventsReasonPayload = {
        events: [{ id: absenceId, ...slotPayload(slot, EventType.ABSENCE) }],
        reasonId,
        student_id: slot.studentId,
        structure_id: structureId,
      };
      return checkHttpError(
        odeServices.http().putJson<void>(`${baseUrl}/events/reason`, payload),
      );
    },

    /**
     * Mark a student late on a register. The back keeps the absence of the
     * student, if any: it has to be deleted separately.
     */
    createLateness({ reasonId, ...slot }: LatenessToSave) {
      return createEvent({
        ...slotPayload(slot, EventType.LATENESS),
        reason_id: reasonId,
      });
    },

    /**
     * Edit the arrival time and the reason of a lateness.
     * @param eventId - Identifier of the lateness.
     */
    updateLateness(eventId: number, { reasonId, ...slot }: LatenessToSave) {
      const payload: EventPayload = {
        ...slotPayload(slot, EventType.LATENESS),
        reason_id: reasonId,
      };
      return checkHttpError(
        odeServices
          .http()
          .putJson<void>(`${baseUrl}/events/${eventId}`, payload),
      );
    },

    /**
     * Delete an event of a register.
     * @param eventId - Identifier of the event.
     */
    deleteEvent(eventId: number) {
      return checkHttpError(
        odeServices.http().delete<void>(`${baseUrl}/events/${eventId}`),
      );
    },
  };
};
