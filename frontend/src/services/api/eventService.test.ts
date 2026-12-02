import { HttpResponse, http } from 'msw';
import { server } from '~/mocks/server';
import { EventPayload } from '~/models/event';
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

describe('eventService.createRemark', () => {
  test('posts the observation of the student on the register', async () => {
    let body: EventPayload | undefined;
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        body = (await request.json()) as EventPayload;
        return HttpResponse.json({ id: 502 }, { status: 201 });
      }),
    );

    const created = await eventService.createRemark({
      ...slot,
      comment: 'Fièvre',
    });

    expect(body).toStrictEqual({
      register_id: 12,
      student_id: 'student-1',
      type_id: 4,
      start_date: '2026-10-13T08:30:00.000',
      end_date: '2026-10-13T11:45:00.000',
      comment: 'Fièvre',
    });
    expect(created.id).toBe(502);
  });
});

describe('eventService.updateRemark', () => {
  test('puts the new text of the observation', async () => {
    let body: EventPayload | undefined;
    let updatedId: string | undefined;
    server.use(
      http.put(`${baseUrl}/events/:id`, async ({ request, params }) => {
        updatedId = params.id as string;
        body = (await request.json()) as EventPayload;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await eventService.updateRemark(502, { ...slot, comment: 'Fièvre' });

    expect(updatedId).toBe('502');
    expect(body).toStrictEqual({
      register_id: 12,
      student_id: 'student-1',
      type_id: 4,
      start_date: '2026-10-13T08:30:00.000',
      end_date: '2026-10-13T11:45:00.000',
      comment: 'Fièvre',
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
      eventService.updateRemark(502, { ...slot, comment: 'Fièvre' }),
    ).rejects.toMatchObject({ name: 'HttpError', status: 500 });
  });
});
