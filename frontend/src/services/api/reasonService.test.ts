import { HttpResponse, http } from 'msw';
import { server } from '~/mocks/server';
import { baseUrl, reasonService } from '.';

describe('reasonService.getAbsenceReasons', () => {
  test('reads the absence reasons of the structure', async () => {
    let params: URLSearchParams | undefined;
    server.use(
      http.get(`${baseUrl}/reasons`, ({ request }) => {
        params = new URL(request.url).searchParams;
        return HttpResponse.json([
          {
            id: 3,
            label: 'Maladie',
            structure_id: 'structure-1',
            hidden: false,
            reason_type_id: 1,
          },
        ]);
      }),
    );

    const reasons = await reasonService.getAbsenceReasons('structure-1');

    expect(params?.get('structureId')).toBe('structure-1');
    expect(params?.get('reasonTypeId')).toBe('1');
    expect(reasons.map(({ label }) => label)).toStrictEqual(['Maladie']);
  });

  test('rejects with the HTTP status when the user has no right', async () => {
    server.use(
      http.get(
        `${baseUrl}/reasons`,
        () => new HttpResponse(null, { status: 403 }),
      ),
    );

    await expect(
      reasonService.getAbsenceReasons('structure-1'),
    ).rejects.toMatchObject({ name: 'HttpError', status: 403 });
  });
});

describe('reasonService.getLatenessReasons', () => {
  test('reads the lateness reasons of the structure', async () => {
    let params: URLSearchParams | undefined;
    server.use(
      http.get(`${baseUrl}/reasons`, ({ request }) => {
        params = new URL(request.url).searchParams;
        return HttpResponse.json([]);
      }),
    );

    await reasonService.getLatenessReasons('structure-1');

    expect(params?.get('structureId')).toBe('structure-1');
    expect(params?.get('reasonTypeId')).toBe('2');
  });
});
