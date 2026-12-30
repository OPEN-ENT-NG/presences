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

/** Its label is wider than the badge of the student row: truncated. */
export const MOCK_LONG_REASON_ID = 5;

export const mockAbsenceReasons: Reason[] = [
  mockReason(1, 'Maladie de l’enfant'),
  mockReason(2, 'Réunion solennelle de famille'),
  mockReason(3, 'Incident de transports'),
  mockReason(4, 'Ancien motif', { hidden: true }),
  mockReason(MULTIPLE_REASONS_ID, 'presences.absence.select.multiple', {
    structure_id: '-1',
  }),

  mockReason(
    MOCK_LONG_REASON_ID,
    'Déplacement familial de longue durée à l’étranger pour raisons exceptionnelles',
  ),
  // System reason, set by the back: its label is an i18n key
  mockReason(-2, 'presences.in.structure', {
    structure_id: '-1',
    hidden: true,
  }),
];

const mockLatenessReason = (
  id: number,
  label: string,
  overrides: Partial<Reason> = {},
) =>
  mockReason(id, label, { reason_type_id: ReasonType.LATENESS, ...overrides });

export const MOCK_HIDDEN_LATENESS_REASON_ID = 13;

export const mockLatenessReasons: Reason[] = [
  mockLatenessReason(11, 'Panne de réveil'),
  mockLatenessReason(12, 'Retard de bus'),
  mockLatenessReason(MOCK_HIDDEN_LATENESS_REASON_ID, 'Ancien motif de retard', {
    hidden: true,
  }),
];
