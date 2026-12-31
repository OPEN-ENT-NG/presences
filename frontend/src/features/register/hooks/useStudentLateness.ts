import { useTranslation } from 'react-i18next';
import { EventType } from '~/models/register';
import { eventService } from '~/services/api';
import {
  LatenessChange,
  arrivalDateOf,
  removeLateness,
  setLateness,
} from '../utils/lateness';
import {
  deleteEvent,
  serverIdOf,
  useStudentEventsMutation,
} from './useStudentEventsMutation';

/** Records, edits or removes the lateness of a student on a register. */
export const useStudentLateness = (registerId: number, studentId: string) => {
  const { t } = useTranslation('presences');

  return useStudentEventsMutation<LatenessChange>({
    registerId,
    studentId,
    errorMessage: t('presences.register.lateness.save.error'),

    save: async (change, { register, create }) => {
      if (!change.late) return deleteEvent(change.latenessId);

      const lateness = {
        registerId,
        studentId,
        startDate: register.start_date,
        endDate: arrivalDateOf(register, change.arrivalTime),
        reasonId: change.reasonId,
      };
      const serverId =
        change.latenessId === undefined
          ? undefined
          : serverIdOf(change.latenessId);
      if (serverId === undefined) {
        await create(eventService.createLateness(lateness));
      } else {
        await eventService.updateLateness(serverId, lateness);
      }
      // The back keeps the absence. Deleted last: nothing is lost on failure
      if (change.absenceId !== undefined) await deleteEvent(change.absenceId);
    },

    preview: (change, { register, temporaryEvent }) =>
      change.late
        ? setLateness(
            temporaryEvent({
              type_id: EventType.LATENESS,
              end_date: arrivalDateOf(register, change.arrivalTime),
              reason_id: change.reasonId,
            }),
          )
        : removeLateness,
  });
};
