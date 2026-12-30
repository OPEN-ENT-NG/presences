import { useToast } from '@edifice.io/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreatedEvent } from '~/models/event';
import { Register, RegisterEvent } from '~/models/register';
import { eventService } from '~/services/api';
import { registerQueryOptions } from '~/services/queries/register';
import { withStudentEvents } from '../utils/studentEvents';

/**
 * An event shown before the server created it has a temporary negative id.
 * Once created, its server id is found here: a change queued behind the
 * creation only knows the temporary one.
 */
const serverIds = new Map<number, number>();
let lastTemporaryId = 0;

/** The id of an event on the server, none if its creation failed. */
export const serverIdOf = (eventId: number) =>
  eventId > 0 ? eventId : serverIds.get(eventId);

/** The creation of a temporary event failed: there is nothing to delete. */
export const deleteEvent = async (eventId: number) => {
  const serverId = serverIdOf(eventId);
  if (serverId !== undefined) await eventService.deleteEvent(serverId);
};

const temporaryEvent = (
  id: number,
  register: Register,
  registerId: number,
  overrides: Pick<RegisterEvent, 'type_id'> & Partial<RegisterEvent>,
): RegisterEvent => ({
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
  id,
});

interface SaveContext {
  register: Register;
  /** Creates the event shown with a temporary id, which gets its server id. */
  create: (request: Promise<CreatedEvent>) => Promise<void>;
}

interface PreviewContext {
  register: Register;
  /** The event to show until the server created it. */
  temporaryEvent: (
    overrides: Pick<RegisterEvent, 'type_id'> & Partial<RegisterEvent>,
  ) => RegisterEvent;
}

interface StudentEventsMutationOptions<Change> {
  registerId: number;
  studentId: string;
  /** Sends the change to the server; it creates one event at most. */
  save: (change: Change, context: SaveContext) => Promise<void>;
  /** The events of the student once the change is made, shown at once. */
  preview: (
    change: Change,
    context: PreviewContext,
  ) => (events: RegisterEvent[]) => RegisterEvent[];
  errorMessage: string;
}

/**
 * Mechanics shared by the changes of the events of a student, without any rule
 * on them: optimistic update, rollback with an error if the server fails, and
 * reload. The changes of a student run one after the other, whatever they are.
 */
export const useStudentEventsMutation = <Change>({
  registerId,
  studentId,
  save,
  preview,
  errorMessage,
}: StudentEventsMutationOptions<Change>) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { queryKey } = registerQueryOptions(registerId);
  // The register prefix matches the changes of every student
  const registerMutationKey = ['register', registerId, 'events'];
  const mutationKey = [...registerMutationKey, studentId];

  const getRegister = () => queryClient.getQueryData(queryKey);
  const setStudentEvents = (
    update: (events: RegisterEvent[]) => RegisterEvent[],
  ) =>
    queryClient.setQueryData(queryKey, (register) =>
      register ? withStudentEvents(register, studentId, update) : register,
    );

  const { mutate } = useMutation({
    mutationKey,
    scope: { id: `register-${registerId}-student-${studentId}` },

    mutationFn: async ({
      change,
      temporaryId,
    }: {
      change: Change;
      temporaryId: number;
    }) => {
      const register = getRegister();
      if (!register) throw new Error('Register not loaded');
      await save(change, {
        register,
        create: async (request) => {
          const { id } = await request;
          // At once: the rest of the change may still fail
          serverIds.set(temporaryId, id);
          setStudentEvents((events) =>
            events.map((event) =>
              event.id === temporaryId ? { ...event, id } : event,
            ),
          );
        },
      });
    },

    onMutate: async ({ change, temporaryId }) => {
      await queryClient.cancelQueries({ queryKey });
      const register = getRegister();
      if (!register) return {};
      const previousEvents = register.students.find(
        ({ id }) => id === studentId,
      )?.events;
      setStudentEvents(
        preview(change, {
          register,
          temporaryEvent: (overrides) =>
            temporaryEvent(temporaryId, register, registerId, overrides),
        }),
      );
      return { previousEvents };
    },

    onError: (_error, _variables, context) => {
      // Only this student, and only if no later change of the student is
      // queued: its optimistic state wins, the reload corrects the rest
      const isLastChange = queryClient.isMutating({ mutationKey }) === 1;
      if (isLastChange && context?.previousEvents) {
        const { previousEvents } = context;
        setStudentEvents(() => previousEvents);
      }
      toast.error(errorMessage);
    },

    onSettled: () => {
      // Load the register again once the last change is over, not to undo the
      // optimistic updates still running
      if (queryClient.isMutating({ mutationKey: registerMutationKey }) === 1) {
        return queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  return {
    mutate: (change: Change) =>
      mutate({ change, temporaryId: --lastTemporaryId }),
  };
};
