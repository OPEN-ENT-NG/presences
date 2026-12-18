import { HttpResponse, http } from 'msw';
import { baseUrl } from '~/services/api';
import { mockAbsenceReasons } from '../datas/reasons';

export const reasonHandlers = [
  http.get(`${baseUrl}/reasons`, () => HttpResponse.json(mockAbsenceReasons)),
];
