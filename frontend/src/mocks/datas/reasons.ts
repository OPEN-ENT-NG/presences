import { MULTIPLE_REASONS_ID, Reason, ReasonType } from '~/models/reason';
import { MOCK_STRUCTURE_ID } from './entry-points';

const mockReason = (
  id: number,
  label: string,
  overrides: Partial<Reason> = {},
): Reason => ({
  id,
  label,
  structure_id: MOCK_STRUCTURE_ID,
  hidden: false,
  reason_type_id: ReasonType.ABSENCE,
  ...overrides,
});

export const mockAbsenceReasons: Reason[] = [
  mockReason(1, 'Maladie de l’enfant'),
  mockReason(2, 'Réunion solennelle de famille'),
  mockReason(3, 'Incident de transports'),
  mockReason(4, 'Ancien motif', { hidden: true }),
  mockReason(MULTIPLE_REASONS_ID, 'presences.absence.select.multiple', {
    structure_id: '-1',
  }),
];
