import { useTranslation } from 'react-i18next';
import { EventSlot } from '~/models/event';
import { EventType } from '~/models/register';
import { eventService } from '~/services/api';
import {
  AbsenceChange,
  addAbsence,
  removeAbsence,
  withAbsenceReason,
} from '../utils/absence';
import {
  deleteEvent,
  serverIdOf,
  useStudentEventsMutation,
} from './useStudentEventsMutation';

/**
 * Marks a student absent or present on a register, or changes the reason of
 * its absence.
 */
export const useStudentAbsence = (registerId: number, studentId: string) => {
  const { t } = useTranslation('presences');

  return useStudentEventsMutation<AbsenceChange>({
    registerId,
    studentId,
    errorMessage: t('presences.absences.update.error'),

    save: async (change, { register, create }) => {
      if (!change.absent) return deleteEvent(change.absenceId);

      const slot: EventSlot = {
        registerId,
        studentId,
        startDate: register.start_date,
        endDate: register.end_date,
      };
      const { absenceId, reasonId } = change;
      if (absenceId === undefined) {
        return create(eventService.createAbsence({ ...slot, reasonId }));
      }
      const serverId = serverIdOf(absenceId);
      if (serverId === undefined) throw new Error('Absence not created');
      await eventService.updateAbsenceReason({
        ...slot,
        absenceId: serverId,
        reasonId,
        structureId: register.structure_id,
      });
    },

    preview: (change, { temporaryEvent }) => {
      if (!change.absent) return removeAbsence;
      if (change.absenceId !== undefined) {
        return withAbsenceReason(change.reasonId);
      }
      return addAbsence(
        temporaryEvent({
          type_id: EventType.ABSENCE,
          reason_id: change.reasonId,
        }),
      );
    },
  });
};
