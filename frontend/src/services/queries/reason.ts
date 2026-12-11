import { queryOptions } from '@tanstack/react-query';
import { reasonService } from '~/services/api';

export const absenceReasonsQueryOptions = (structureId: string) =>
  queryOptions({
    queryKey: ['reasons', 'absence', structureId],
    queryFn: () => reasonService.getAbsenceReasons(structureId),
    select: (reasons) => reasons.filter(({ hidden }) => !hidden),
    staleTime: Infinity,
  });
