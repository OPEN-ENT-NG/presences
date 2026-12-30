import { HttpResponse, http } from 'msw';
import { server } from '~/mocks/server';
import { EventPayload, EventsReasonPayload } from '~/models/event';
import { baseUrl, eventService } from '.';

const slot = {
  registerId: 12,
  studentId: 'student-1',
  startDate: '2026-10-13T08:30:00.000',
  endDate: '2026-10-13T11:45:00.000',
};

const absence = { ...slot, reasonId: 3 };

describe('eventService.createAbsence', () => {
  test('posts an absence of the student with its reason and returns its id', async () => {
    let body: EventPayload | undefined;
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        body = (await request.json()) as EventPayload;
        return HttpResponse.json({ id: 501 }, { status: 201 });
      }),
    );

    const created = await eventService.createAbsence(absence);

    expect(body).toStrictEqual({
      register_id: 12,
      student_id: 'student-1',
      type_id: 1,
      start_date: '2026-10-13T08:30:00.000',
      end_date: '2026-10-13T11:45:00.000',
      reason_id: 3,
    });
    expect(created.id).toBe(501);
  });

  test('posts an absence without reason', async () => {
    let body: EventPayload | undefined;
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        body = (await request.json()) as EventPayload;
        return HttpResponse.json({ id: 501 }, { status: 201 });
      }),
    );

    await eventService.createAbsence({ ...slot, reasonId: null });

    expect(body?.reason_id).toBeNull();
  });

  test('rejects with the HTTP status when the API fails', async () => {
    server.use(
      http.post(
        `${baseUrl}/events`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await expect(eventService.createAbsence(absence)).rejects.toMatchObject({
      name: 'HttpError',
      status: 500,
    });
  });
});

describe('eventService.updateAbsenceReason', () => {
  const change = {
    ...slot,
    absenceId: 501,
    reasonId: 2,
    structureId: 'structure-1',
  };

  test('puts the new reason of the absence of the student', async () => {
    let body: EventsReasonPayload | undefined;
    server.use(
      http.put(`${baseUrl}/events/reason`, async ({ request }) => {
        body = (await request.json()) as EventsReasonPayload;
        return HttpResponse.json({ status: 'ok' });
      }),
    );

    await eventService.updateAbsenceReason(change);

    expect(body).toStrictEqual({
      events: [
        {
          id: 501,
          register_id: 12,
          student_id: 'student-1',
          type_id: 1,
          start_date: '2026-10-13T08:30:00.000',
          end_date: '2026-10-13T11:45:00.000',
        },
      ],
      reasonId: 2,
      student_id: 'student-1',
      structure_id: 'structure-1',
    });
  });

  test('rejects with the HTTP status when the API fails', async () => {
    server.use(
      http.put(
        `${baseUrl}/events/reason`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await expect(
      eventService.updateAbsenceReason(change),
    ).rejects.toMatchObject({ name: 'HttpError', status: 500 });
  });
});

const lateness = { ...slot, endDate: '2026-10-13T09:15:00', reasonId: 11 };

const latenessPayload: EventPayload = {
  register_id: 12,
  student_id: 'student-1',
  type_id: 2,
  start_date: '2026-10-13T08:30:00.000',
  end_date: '2026-10-13T09:15:00',
  reason_id: 11,
};

describe('eventService.createLateness', () => {
  test('posts a lateness ending at the arrival and returns its id', async () => {
    let body: unknown;
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: 502 }, { status: 201 });
      }),
    );

    const created = await eventService.createLateness(lateness);

    expect(body).toStrictEqual(latenessPayload);
    expect(created.id).toBe(502);
  });
});

describe('eventService.updateLateness', () => {
  test('puts the lateness by its identifier', async () => {
    let updated: unknown;
    server.use(
      http.put(`${baseUrl}/events/:id`, async ({ params, request }) => {
        updated = { id: params.id, body: await request.json() };
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await eventService.updateLateness(502, { ...lateness, reasonId: null });

    expect(updated).toStrictEqual({
      id: '502',
      body: { ...latenessPayload, reason_id: null },
    });
  });

  test('rejects with the HTTP status when the API fails', async () => {
    server.use(
      http.put(
        `${baseUrl}/events/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await expect(
      eventService.updateLateness(502, lateness),
    ).rejects.toMatchObject({ name: 'HttpError', status: 500 });
  });
});

describe('eventService.deleteEvent', () => {
  test('deletes the event by its identifier', async () => {
    let deletedId: string | undefined;
    server.use(
      http.delete(`${baseUrl}/events/:id`, ({ params }) => {
        deletedId = params.id as string;
        return HttpResponse.json({});
      }),
    );

    await eventService.deleteEvent(501);

    expect(deletedId).toBe('501');
  });

  test('rejects with the HTTP status when the API fails', async () => {
    server.use(
      http.delete(
        `${baseUrl}/events/:id`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await expect(eventService.deleteEvent(501)).rejects.toMatchObject({
      name: 'HttpError',
      status: 500,
    });
  });
});
