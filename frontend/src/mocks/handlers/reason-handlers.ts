import { HttpResponse, http } from 'msw';
import { ReasonType } from '~/models/reason';
import { baseUrl } from '~/services/api';
import { mockAbsenceReasons, mockLatenessReasons } from '../datas/reasons';

export const reasonHandlers = [
  http.get(`${baseUrl}/reasons`, ({ request }) => {
    const type = Number(new URL(request.url).searchParams.get('reasonTypeId'));
    return HttpResponse.json(
      type === ReasonType.LATENESS ? mockLatenessReasons : mockAbsenceReasons,
    );
  }),
];
