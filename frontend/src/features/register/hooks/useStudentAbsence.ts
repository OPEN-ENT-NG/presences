import { useToast } from '@edifice.io/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EventSlot } from '~/models/event';
import { EventType, Register, RegisterEvent } from '~/models/register';
import { eventService } from '~/services/api';
import { registerQueryOptions } from '~/services/queries/register';
import {
  AbsenceChange,
  addAbsence,
  removeAbsence,
  withAbsenceReason,
  withStudentEvents,
} from '../utils/absence';

/**
 * An event shown before the server created it has a temporary negative id.
 * Once created, its server id is found here: a change queued behind the
 * creation only knows the temporary one.
 */
const serverIds = new Map<number, number>();
let lastTemporaryId = 0;

const serverIdOf = (eventId: number) =>
  eventId > 0 ? eventId : serverIds.get(eventId);

const temporaryEvent = (
  register: Register,
  registerId: number,
  overrides: Pick<RegisterEvent, 'type_id'> & Partial<RegisterEvent>,
): RegisterEvent => ({
  id: --lastTemporaryId,
  start_date: register.start_date,
  end_date: register.end_date,
  comment: '',
  owner: { id: '', displayName: '', firstName: '', lastName: '', info: null },
  counsellor_input: false,
  counsellor_regularisation: false,
  followed: false,
  massmailed: false,
  register_id: registerId,
  reason_id: null,
  ...overrides,
});

/** The creation of a temporary event failed: there is nothing to delete. */
const deleteEvent = async (eventId: number) => {
  const serverId = serverIdOf(eventId);
  if (serverId !== undefined) await eventService.deleteEvent(serverId);
};

/**
 * Marks a student absent or present on a register, with an optimistic update:
 * the row changes at once and goes back to its previous state if the server
 * fails. The changes of a student run one after the other.
 */
export const useStudentAbsence = (registerId: number, studentId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('presences');
  const { queryKey } = registerQueryOptions(registerId);
  // The register prefix matches the changes of every student
  const registerMutationKey = ['register', registerId, 'absence'];
  const mutationKey = [...registerMutationKey, studentId];

  const getRegister = () => queryClient.getQueryData(queryKey);
  const setStudentEvents = (
    update: (events: RegisterEvent[]) => RegisterEvent[],
  ) =>
    queryClient.setQueryData(queryKey, (register) =>
      register ? withStudentEvents(register, studentId, update) : register,
    );
  const replaceId = (temporaryId: number, serverId: number) =>
    setStudentEvents((events) =>
      events.map((event) =>
        event.id === temporaryId ? { ...event, id: serverId } : event,
      ),
    );

  return useMutation({
    mutationKey,
    scope: { id: `register-${registerId}-student-${studentId}` },

    mutationFn: async (change: AbsenceChange) => {
      const register = getRegister();
      if (!register) throw new Error('Register not loaded');
      const slot: EventSlot = {
        registerId,
        studentId,
        startDate: register.start_date,
        endDate: register.end_date,
      };
      if (!change.absent) {
        await deleteEvent(change.absenceId);
        return {};
      }
      if (change.absenceId !== undefined) {
        const absenceId = serverIdOf(change.absenceId);
        if (absenceId === undefined) throw new Error('Absence not created');
        await eventService.updateAbsenceReason({
          ...slot,
          absenceId,
          reasonId: change.reasonId,
          structureId: register.structure_id,
        });
        return {};
      }
      const absence = await eventService.createAbsence({
        ...slot,
        reasonId: change.reasonId,
      });
      return { absence };
    },

    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey });
      const register = getRegister();
      const student = register?.students.find(({ id }) => id === studentId);
      const previousEvents = student?.events;
      if (!register || !change.absent) {
        setStudentEvents(removeAbsence);
        return { previousEvents };
      }
      if (change.absenceId !== undefined) {
        setStudentEvents(withAbsenceReason(change.reasonId));
        return { previousEvents };
      }
      const absence = temporaryEvent(register, registerId, {
        type_id: EventType.ABSENCE,
        reason_id: change.reasonId,
      });
      setStudentEvents(addAbsence(absence));
      return { previousEvents, temporaryAbsenceId: absence.id };
    },

    onSuccess: (saved, _change, context) => {
      if (saved.absence && context.temporaryAbsenceId !== undefined) {
        serverIds.set(context.temporaryAbsenceId, saved.absence.id);
        replaceId(context.temporaryAbsenceId, saved.absence.id);
      }
    },

    onError: (_error, _change, context) => {
      // Only this student, and only if no later change of the student is
      // queued: its optimistic state wins, the reload corrects the rest
      const isLastChange = queryClient.isMutating({ mutationKey }) === 1;
      if (isLastChange && context?.previousEvents) {
        const { previousEvents } = context;
        setStudentEvents(() => previousEvents);
      }
      toast.error(t('presences.absences.update.error'));
    },

    onSettled: () => {
      // Load the register again once the last change is over, not to undo the
      // optimistic updates still running
      if (queryClient.isMutating({ mutationKey: registerMutationKey }) === 1) {
        return queryClient.invalidateQueries({ queryKey });
      }
    },
  });
};
