import { queryOptions } from '@tanstack/react-query';
import { MULTIPLE_REASONS_ID } from '~/models/reason';
import { reasonService } from '~/services/api';

export const absenceReasonsQueryOptions = (structureId: string) =>
  queryOptions({
    queryKey: ['reasons', 'absence', structureId],
    queryFn: () => reasonService.getAbsenceReasons(structureId),
    select: (reasons) =>
      reasons.filter(({ id, hidden }) => !hidden && id !== MULTIPLE_REASONS_ID),
    staleTime: Infinity,
  });

/** Also the hidden reasons: a lateness keeps the reason it was given. */
export const latenessReasonsQueryOptions = (structureId: string) =>
  queryOptions({
    queryKey: ['reasons', 'lateness', structureId],
    queryFn: () => reasonService.getLatenessReasons(structureId),
    staleTime: Infinity,
  });
