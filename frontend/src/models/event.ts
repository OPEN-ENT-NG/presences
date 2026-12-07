import { EventType } from './register';

/** Body of `POST /presences/events` and `PUT /presences/events/:id`. */
export interface EventPayload {
  register_id: number;
  student_id: string;
  type_id: EventType;
  /** Same format as the register dates */
  start_date: string;
  end_date: string;
  reason_id?: number | null;
  comment?: string;
}

/** Response of `POST /presences/events`: the created row, only its `id` is read. */
export interface CreatedEvent {
  id: number;
}

export interface EventSlot {
  registerId: number;
  studentId: string;
  startDate: string;
  endDate: string;
}

export interface AbsenceToCreate extends EventSlot {
  reasonId: number | null;
}

export interface RemarkToSave extends EventSlot {
  comment: string;
}
