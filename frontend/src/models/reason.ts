export enum ReasonType {
  ABSENCE = 1,
  LATENESS = 2,
}

/** Technical reason of the back, for a period whose events have several reasons. */
export const MULTIPLE_REASONS_ID = -1;

export interface Reason {
  id: number;
  label: string;
  structure_id: string;
  hidden: boolean;
  reason_type_id: ReasonType;
}
