import i18n from 'i18next';
import { HttpResponse, http } from 'msw';
import { RouteObject } from 'react-router-dom';
import {
  MOCK_REGISTER_AFTERNOON_ID,
  MOCK_REGISTER_MORNING_ID,
  mockCourses,
} from '~/mocks/datas/courses';
import { mockRegisterMorning, mockRegisters } from '~/mocks/datas/registers';
import { renderWithRoutes } from '~/mocks/renderWithRoutes';
import { server } from '~/mocks/server';
import { act, fireEvent, screen, waitFor, within } from '~/mocks/setup';
import { CreateEventPayload } from '~/models/event';
import { queryClient } from '~/providers';
import { baseUrl } from '~/services/api';
import { RouteError } from '../errors/route-error';
import { Register, loader } from '.';

const routes: RouteObject[] = [
  {
    path: '/registers/:registerId',
    loader: loader(queryClient),
    Component: Register,
    errorElement: <RouteError notFound="register" />,
  },
];

/** The photo of a student row: decorative, so without an accessible name. */
const photoOf = (row: HTMLElement) =>
  row.querySelector('.avatar img') as HTMLImageElement;

/** The name of a student row. */
const nameOf = (row: HTMLElement) =>
  row.querySelector('.register-student__name')?.textContent;

const openRegister = (registerId: number) =>
  renderWithRoutes(routes, [`/registers/${registerId}`]);

beforeAll(() => {
  i18n.addResources('fr', 'presences', {
    'presences.register': 'Appels',
    'presences.register.groups.title': 'Appels des [[groups]]',
    'presences.register.period.morning': 'Matinée du [[date]]',
    'presences.register.period.afternoon': 'Après-midi du [[date]]',
    'presences.register.last.course.absent': 'Absent au cours précédent',
    'presences.register.validation': 'Valider appel',
    'presences.register.presence.present': 'Présent',
    'presences.register.presence.absent': 'Absent',
    'presences.register.presence.student': 'Présence de [[name]]',
    'presences.absences.update.error':
      "Erreur lors de la modification de l'absence",
  });
});

afterAll(() => i18n.removeResourceBundle('fr', 'presences'));

afterEach(() => queryClient.clear());

describe('register page', () => {
  it('shows the classes and groups of the course in the title', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Appels des CE1 A',
      }),
    ).toBeInTheDocument();
  });

  it('falls back to a generic title when the course is not in the day', async () => {
    server.use(http.get(`${baseUrl}/courses`, () => HttpResponse.json([])));

    openRegister(MOCK_REGISTER_MORNING_ID);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Appels' }),
    ).toBeInTheDocument();
  });

  it('falls back to a generic title when the courses cannot be read', async () => {
    server.use(
      http.get(
        `${baseUrl}/courses`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    openRegister(MOCK_REGISTER_MORNING_ID);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Appels' }),
    ).toBeInTheDocument();
  });

  it('falls back to a generic title when the course has no class nor group', async () => {
    server.use(
      http.get(`${baseUrl}/courses`, () =>
        HttpResponse.json(
          mockCourses.map((course) => ({ ...course, classes: [], groups: [] })),
        ),
      ),
    );

    openRegister(MOCK_REGISTER_MORNING_ID);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Appels' }),
    ).toBeInTheDocument();
  });

  it('labels a morning register', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    expect(
      await screen.findByText('Matinée du mardi 13 octobre 2026'),
    ).toBeInTheDocument();
  });

  it('labels an afternoon register', async () => {
    openRegister(MOCK_REGISTER_AFTERNOON_ID);

    expect(
      await screen.findByText('Après-midi du mardi 13 octobre 2026'),
    ).toBeInTheDocument();
  });

  it('lists the students in alphabetical order, each with a photo', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    const rows = await screen.findAllByTestId(/^presences-row-student-/);

    expect(rows.map(nameOf)).toStrictEqual([
      'ANDRÉ Lucas',
      'BERNARD Hugo',
      'FOURNIER Adam',
      'GIRARD Chloé',
      'LEFEBVRE Nathan',
      'MOREAU Jade',
      'PETIT Léa',
      'ROUX Inès',
    ]);
    expect(photoOf(rows[0]!)).toHaveAttribute(
      'src',
      '/userbook/avatar/student-4?thumbnail=100x100',
    );
    // Decorative: screen readers only read the name once
    expect(photoOf(rows[0]!)).toHaveAttribute('alt', '');
  });

  it('shows the default avatar when the photo cannot be loaded', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    const photo = photoOf(
      await screen.findByTestId('presences-row-student-student-4'),
    );
    fireEvent.error(photo);

    expect(photo).not.toHaveAttribute(
      'src',
      '/userbook/avatar/student-4?thumbnail=100x100',
    );
  });

  it('flags only the students absent from the previous course', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    const flags = await screen.findAllByRole('img', {
      name: 'Absent au cours précédent',
    });

    expect(flags).toHaveLength(1);
    expect(
      screen.getByTestId('presences-row-student-student-2'),
    ).toContainElement(flags[0]!);
  });

  it('ends the list with the footer and its validation button', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    const footer = await screen.findByTestId('presences-footer-register');

    expect(
      within(footer).getByRole('button', { name: 'Valider appel' }),
    ).toBeInTheDocument();
  });

  it('shows the skeleton when the register is loaded again', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    await screen.findByRole('heading', { level: 1, name: 'Appels des CE1 A' });
    // Holds the second load until the skeleton is checked
    let releaseRegister = () => {};
    const registerHeld = new Promise<void>((resolve) => {
      releaseRegister = resolve;
    });
    server.use(
      http.get(`${baseUrl}/registers/:id`, async () => {
        await registerHeld;
      }),
    );

    // Back to a register with no data, like the "Trigger loading" of the devtools
    act(() => {
      queryClient.resetQueries({
        queryKey: ['register', MOCK_REGISTER_MORNING_ID],
      });
    });

    expect(
      await screen.findByRole('status', {
        name: 'presences.register.loading.text',
      }),
    ).toBeInTheDocument();
    releaseRegister();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Appels des CE1 A',
      }),
    ).toBeInTheDocument();
  });
});

describe('marking a student absent', () => {
  /** The events of a morning student, as recorded by the mock server. */
  const eventsOf = (studentId: string) =>
    mockRegisters[MOCK_REGISTER_MORNING_ID]!.students.find(
      ({ id }) => id === studentId,
    )?.events ?? [];

  /** The presence choices of a student, found by its accessible name. */
  const choicesOf = async (name: string) => {
    const group = await screen.findByRole('radiogroup', {
      name: `Présence de ${name}`,
    });
    return {
      present: () => within(group).getByRole('radio', { name: 'Présent' }),
      absent: () => within(group).getByRole('radio', { name: 'Absent' }),
    };
  };

  /** A promise the test resolves when it wants, to hold a response. */
  const hold = () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    return { held, release };
  };

  const errorMessage = "Erreur lors de la modification de l'absence";

  it('shows whether each student is present or absent', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    const lea = await choicesOf('PETIT Léa');
    const jade = await choicesOf('MOREAU Jade');

    expect(lea.present()).toBeChecked();
    expect(lea.absent()).not.toBeChecked();
    expect(jade.absent()).toBeChecked();
  });

  it('marks a student absent at once, then records the absence', async () => {
    const absence = hold();
    const bodies: CreateEventPayload[] = [];
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        bodies.push((await request.clone().json()) as CreateEventPayload);
        // No response: the mock handler records the absence
        await absence.held;
      }),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');

    fireEvent.click(lea.absent());

    // Before the answer of the server, still held
    await waitFor(() => expect(lea.absent()).toBeChecked());
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies).toStrictEqual([
      {
        register_id: MOCK_REGISTER_MORNING_ID,
        student_id: 'student-1',
        type_id: 1,
        start_date: mockRegisterMorning.start_date,
        end_date: mockRegisterMorning.end_date,
      },
    ]);
    absence.release();
    // Still absent once the register is loaded again
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(1));
    expect(lea.absent()).toBeChecked();
  });

  it('marks an absent student present again, without confirmation', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    fireEvent.click(lea.absent());
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(1));
    const absenceId = eventsOf('student-1')[0]!.id;
    const deleted: string[] = [];
    server.use(
      http.delete(`${baseUrl}/events/:id`, ({ params }) => {
        deleted.push(params.id as string);
      }),
    );

    fireEvent.click(lea.present());

    await waitFor(() => expect(lea.present()).toBeChecked());
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(0));
    expect(deleted).toStrictEqual([String(absenceId)]);
  });

  it('goes back to the previous state with an error when the server fails', async () => {
    server.use(
      http.post(
        `${baseUrl}/events`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');

    fireEvent.click(lea.absent());

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(lea.present()).toBeChecked();
  });

  it('removes the absence with its server id when the student is marked present before it is created', async () => {
    const absence = hold();
    const calls: string[] = [];
    server.use(
      http.post(`${baseUrl}/events`, async () => {
        calls.push('POST');
        await absence.held;
      }),
      http.delete(`${baseUrl}/events/:id`, ({ params }) => {
        calls.push(`DELETE ${params.id}`);
      }),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');

    fireEvent.click(lea.absent());
    await waitFor(() => expect(calls).toStrictEqual(['POST']));
    fireEvent.click(lea.present());
    await waitFor(() => expect(lea.present()).toBeChecked());
    absence.release();

    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toMatch(/^DELETE \d+$/);
    expect(Number(calls[1]!.split(' ')[1])).toBeGreaterThan(0);
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(0));
    expect(lea.present()).toBeChecked();
  });

  it('keeps the last choice when an earlier change of the student fails', async () => {
    const firstAbsence = hold();
    let posts = 0;
    server.use(
      http.post(`${baseUrl}/events`, async () => {
        posts++;
        if (posts === 1) {
          await firstAbsence.held;
          return new HttpResponse(null, { status: 500 });
        }
        // The last absence: held until the end of the test
        await new Promise(() => {});
      }),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');

    fireEvent.click(lea.absent());
    await waitFor(() => expect(lea.absent()).toBeChecked());
    fireEvent.click(lea.present());
    await waitFor(() => expect(lea.present()).toBeChecked());
    fireEvent.click(lea.absent());
    await waitFor(() => expect(lea.absent()).toBeChecked());
    firstAbsence.release();

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(lea.absent()).toBeChecked();
  });
});
