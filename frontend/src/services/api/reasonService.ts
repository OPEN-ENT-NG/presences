import { odeServices } from '@edifice.io/client';
import { Reason, ReasonType } from '~/models/reason';
import { baseUrl } from '.';
import { checkHttpError } from './http';

export const createReasonService = () => {
  return {
    getAbsenceReasons(structureId: string) {
      return checkHttpError(
        odeServices.http().get<Reason[]>(`${baseUrl}/reasons`, {
          queryParams: { structureId, reasonTypeId: ReasonType.ABSENCE },
        }),
      );
    },
  };
};
