import { odeServices } from '@edifice.io/client';
import {
  AbsenceToCreate,
  CreateEventPayload,
  CreatedEvent,
} from '~/models/event';
import { EventType } from '~/models/register';
import { baseUrl } from '.';
import { checkHttpError } from './http';

export const createEventService = () => {
  return {
    /**
     * Mark a student absent on a register. The back also deletes the lateness
     * and the departure of the student on this register.
     */
    createAbsence({
      registerId,
      studentId,
      startDate,
      endDate,
    }: AbsenceToCreate) {
      const payload: CreateEventPayload = {
        register_id: registerId,
        student_id: studentId,
        type_id: EventType.ABSENCE,
        start_date: startDate,
        end_date: endDate,
      };
      return checkHttpError(
        odeServices.http().postJson<CreatedEvent>(`${baseUrl}/events`, payload),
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
