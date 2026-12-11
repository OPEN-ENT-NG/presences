import { EventType } from './register';

/** Body of `POST /presences/events`. */
export interface CreateEventPayload {
  register_id: number;
  student_id: string;
  type_id: EventType;
  /** Same format as the register dates */
  start_date: string;
  end_date: string;
}

/** Response of `POST /presences/events`: the created row, only its `id` is read. */
export interface CreatedEvent {
  id: number;
}

/** An absence to create, on the time slot of its register. */
export interface AbsenceToCreate {
  registerId: number;
  studentId: string;
  startDate: string;
  endDate: string;
}
