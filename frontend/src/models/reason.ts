export enum ReasonType {
  ABSENCE = 1,
  LATENESS = 2,
}

export interface Reason {
  id: number;
  label: string;
  structure_id: string;
  hidden: boolean;
  reason_type_id: ReasonType;
}
