import { odeServices } from '@edifice.io/client';
import {
  AbsenceToCreate,
  CreatedEvent,
  EventPayload,
  EventSlot,
  RemarkToSave,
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

const remarkPayload = ({ comment, ...slot }: RemarkToSave): EventPayload => ({
  ...slotPayload(slot, EventType.REMARK),
  comment,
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

    createRemark(remark: RemarkToSave) {
      return createEvent(remarkPayload(remark));
    },

    updateRemark(remarkId: number, remark: RemarkToSave) {
      return checkHttpError(
        odeServices
          .http()
          .putJson<void>(
            `${baseUrl}/events/${remarkId}`,
            remarkPayload(remark),
          ),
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
