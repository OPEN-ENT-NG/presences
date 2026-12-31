import { HttpResponse, http } from 'msw';
import { EventPayload, EventsReasonPayload } from '~/models/event';
import { EventType } from '~/models/register';
import { baseUrl } from '~/services/api';
import { mockEvent, mockRegisters } from '../datas/registers';

let nextEventId = 10000;

const studentWithEvent = (id: number) =>
  Object.values(mockRegisters)
    .flatMap((register) => register.students)
    .find(({ events }) => events.some((event) => event.id === id));

/**
 * MSW Handlers
 * Mock HTTP methods for event service, writing to the mock registers
 */
export const eventHandlers = [
  // Create an event; an absence also deletes the lateness and the departure
  http.post(`${baseUrl}/events`, async ({ request }) => {
    const body = (await request.json()) as EventPayload;
    const student = mockRegisters[body.register_id]?.students.find(
      ({ id }) => id === body.student_id,
    );
    if (!student) {
      return new HttpResponse(null, { status: 500 });
    }
    const event = mockEvent(body.register_id, {
      id: nextEventId++,
      type_id: body.type_id,
      start_date: body.start_date,
      end_date: body.end_date,
      reason_id: body.reason_id ?? null,
    });
    if (body.type_id === EventType.ABSENCE) {
      student.events = student.events.filter(
        ({ type_id }) =>
          type_id !== EventType.LATENESS && type_id !== EventType.DEPARTURE,
      );
    }
    student.events = [...student.events, event];
    return HttpResponse.json({ id: event.id }, { status: 201 });
  }),

  // Before "/events/:id", which matches it too
  http.put(`${baseUrl}/events/reason`, async ({ request }) => {
    const body = (await request.json()) as EventsReasonPayload;
    body.events.forEach(({ id }) => {
      const student = studentWithEvent(id);
      if (!student) return;
      student.events = student.events.map((event) =>
        event.id === id ? { ...event, reason_id: body.reasonId } : event,
      );
    });
    return HttpResponse.json({ status: 'ok' });
  }),

  // Edit a lateness: only its end and its reason are updated
  http.put(`${baseUrl}/events/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const student = studentWithEvent(id);
    if (!student) {
      return new HttpResponse(null, { status: 500 });
    }
    const { end_date, reason_id = null } =
      (await request.json()) as EventPayload;
    student.events = student.events.map((event) =>
      event.id === id ? { ...event, end_date, reason_id } : event,
    );
    return new HttpResponse(null, { status: 204 });
  }),

  // Delete an event
  http.delete(`${baseUrl}/events/:id`, ({ params }) => {
    const id = Number(params.id);
    const student = studentWithEvent(id);
    if (!student) {
      return new HttpResponse(null, { status: 404 });
    }
    student.events = student.events.filter((event) => event.id !== id);
    return HttpResponse.json({});
  }),
];
