import { useToast } from '@edifice.io/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EventType, Register, RegisterEvent } from '~/models/register';
import { eventService } from '~/services/api';
import { registerQueryOptions } from '~/services/queries/register';
import {
  PresenceChange,
  addAbsence,
  removeAbsence,
  withStudentEvents,
} from '../utils/absence';

/**
 * An absence shown before the server created it has a temporary negative id.
 * Once created, its server id is found here: a removal queued behind the
 * creation only knows the temporary one.
 */
const serverIds = new Map<number, number>();
let lastTemporaryId = 0;

/** The server id of an absence; a temporary one is forgotten once read. */
const takeServerId = (absenceId: number) => {
  if (absenceId > 0) return absenceId;
  const serverId = serverIds.get(absenceId);
  serverIds.delete(absenceId);
  return serverId;
};

const temporaryAbsence = (
  register: Register,
  registerId: number,
): RegisterEvent => ({
  id: --lastTemporaryId,
  type_id: EventType.ABSENCE,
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
});

/**
 * Marks a student absent or present on a register, with an optimistic update:
 * the row changes at once and goes back to its previous state if the server
 * fails. The changes of a student run one after the other.
 */
export const useStudentPresence = (registerId: number, studentId: string) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation('presences');
  const { queryKey } = registerQueryOptions(registerId);
  // The register prefix matches the changes of every student
  const registerMutationKey = ['register', registerId, 'presence'];
  const mutationKey = [...registerMutationKey, studentId];

  const getRegister = () => queryClient.getQueryData(queryKey);
  const setStudentEvents = (
    update: (events: RegisterEvent[]) => RegisterEvent[],
  ) =>
    queryClient.setQueryData(queryKey, (register) =>
      register ? withStudentEvents(register, studentId, update) : register,
    );

  return useMutation({
    mutationKey,
    scope: { id: `register-${registerId}-student-${studentId}` },

    mutationFn: async (change: PresenceChange) => {
      const register = getRegister();
      if (!register) throw new Error('Register not loaded');
      if (change.absent) {
        return eventService.createAbsence({
          registerId,
          studentId,
          startDate: register.start_date,
          endDate: register.end_date,
        });
      }
      const absenceId = takeServerId(change.absenceId);
      // The creation failed: there is nothing to delete
      if (absenceId !== undefined) await eventService.deleteEvent(absenceId);
    },

    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey });
      const register = getRegister();
      const student = register?.students.find(({ id }) => id === studentId);
      const previousEvents = student?.events;
      const temporary =
        change.absent && register
          ? temporaryAbsence(register, registerId)
          : undefined;
      setStudentEvents(temporary ? addAbsence(temporary) : removeAbsence);
      return { previousEvents, temporaryId: temporary?.id };
    },

    onSuccess: (created, _change, context) => {
      if (!created || context?.temporaryId === undefined) return;
      serverIds.set(context.temporaryId, created.id);
      // Later removals read the server id
      setStudentEvents((events) =>
        events.map((event) =>
          event.id === context.temporaryId
            ? { ...event, id: created.id }
            : event,
        ),
      );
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
