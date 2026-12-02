import { EventType, RegisterEvent, RegisterStudent } from '~/models/register';

/** Even an old one on a present student: there is one per student and register. */
export const remarkOf = (student: Pick<RegisterStudent, 'events'>) =>
  student.events.find((event) => event.type_id === EventType.REMARK);

export type RemarkOperation =
  | { kind: 'none' }
  | { kind: 'create'; comment: string }
  | { kind: 'update'; remarkId: number; comment: string }
  | { kind: 'delete'; remarkId: number };

export const remarkOperation = (
  existing: RegisterEvent | undefined,
  text: string,
): RemarkOperation => {
  const comment = text.trim();
  if (!existing)
    return comment ? { kind: 'create', comment } : { kind: 'none' };
  if (!comment) return { kind: 'delete', remarkId: existing.id };
  if (comment === existing.comment) return { kind: 'none' };
  return { kind: 'update', remarkId: existing.id, comment };
};

export const withoutRemark = (events: RegisterEvent[]) =>
  events.filter(({ type_id }) => type_id !== EventType.REMARK);

export const withRemark =
  (remark: RegisterEvent) => (events: RegisterEvent[]) => [
    ...withoutRemark(events),
    remark,
  ];
