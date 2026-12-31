import { odeServices } from '@edifice.io/client';
import { Reason, ReasonType } from '~/models/reason';
import { baseUrl } from '.';
import { checkHttpError } from './http';

export const createReasonService = () => {
  const getReasons = (structureId: string, reasonTypeId: ReasonType) =>
    checkHttpError(
      odeServices.http().get<Reason[]>(`${baseUrl}/reasons`, {
        queryParams: { structureId, reasonTypeId },
      }),
    );

  return {
    getAbsenceReasons(structureId: string) {
      return getReasons(structureId, ReasonType.ABSENCE);
    },

    getLatenessReasons(structureId: string) {
      return getReasons(structureId, ReasonType.LATENESS);
    },
  };
};
