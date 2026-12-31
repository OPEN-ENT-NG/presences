import i18n from 'i18next';
import { HttpResponse, http } from 'msw';
import { RouteObject } from 'react-router-dom';
import {
  MOCK_REGISTER_AFTERNOON_ID,
  MOCK_REGISTER_MORNING_ID,
  mockCourses,
} from '~/mocks/datas/courses';
import { MOCK_HIDDEN_LATENESS_REASON_ID } from '~/mocks/datas/reasons';
import {
  mockEvent,
  mockRegisterMorning,
  mockRegisters,
} from '~/mocks/datas/registers';
import { renderWithRoutes } from '~/mocks/renderWithRoutes';
import { server } from '~/mocks/server';
import { act, fireEvent, screen, waitFor, within } from '~/mocks/setup';
import { EventPayload, EventsReasonPayload } from '~/models/event';
import { EventType } from '~/models/register';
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
    'presences.register.absence.add': 'Ajout d’une absence',
    'presences.register.absence.edit': 'Modification d’une absence',
    'presences.register.absence.student': 'Absence [[name]]',
    'presences.register.absence.reason.label': 'Motif : [[reason]]',
    'presences.register.absence.reason.none': 'Absence sans motif',
    'presences.in.structure': 'Présence dans l’établissement',
    'presences.register.absence.reason.placeholder': 'Sélectionner un motif',
    'presences.register.period.morning.groups':
      'Matinée du [[date]] des [[groups]]',
    'presences.register.period.afternoon.groups':
      'Après-midi du [[date]] des [[groups]]',
    'presences.absence.reason.this': 'Motif de l’absence',
    'presences.register.student.actions': 'Actions pour [[name]]',
    'presences.register.lateness.add': 'Ajouter un retard',
    'presences.register.lateness.edit': 'Modifier le retard',
    'presences.register.lateness.departure.add': 'Ajout d’un retard ou départ',
    'presences.register.lateness.departure.edit':
      'Modification d’un retard ou départ',
    'presences.register.lateness.student': 'Retard [[name]]',
    'presences.register.lateness.arrival': 'Arrivée [[time]]',
    'presences.register.lateness.arrival.time': 'Heure d’arrivée',
    'presences.register.lateness.save.error':
      'Erreur lors de l’enregistrement du retard',
    'presences.lateness.reason': 'Motif du retard',
    'presences.absence.no.reason': 'Sans motif',
    'presences.collective.absences.form.cancel': 'Annuler',
    'presences.collective.absences.form.submit': 'Valider',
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

  /** The absence choices of a student, found by its accessible name. */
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

  const badgeTestId = /^presences-button-absence-reason-/;

  const absenceDialog = () =>
    screen.findByRole('dialog', { name: 'Ajout d’une absence' });

  it('opens the absence modal of the student without recording anything', async () => {
    const posts: unknown[] = [];
    server.use(
      http.post(`${baseUrl}/events`, ({ request }) => {
        posts.push(request.url);
      }),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');

    fireEvent.click(lea.absent());

    const dialog = await absenceDialog();
    expect(
      within(dialog).getByText('Matinée du mardi 13 octobre 2026 des CE1 A'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Absence PETIT Léa')).toBeInTheDocument();
    expect(lea.present()).toBeChecked();
    expect(posts).toStrictEqual([]);
  });

  it('does not reopen the absence modal after leaving the register with it open', async () => {
    const { unmount } = openRegister(MOCK_REGISTER_MORNING_ID);
    fireEvent.click((await choicesOf('PETIT Léa')).absent());
    await absenceDialog();

    unmount();
    openRegister(MOCK_REGISTER_MORNING_ID);
    await choicesOf('PETIT Léa');

    expect(
      screen.queryByRole('dialog', { name: 'Ajout d’une absence' }),
    ).not.toBeInTheDocument();
  });

  it('shows whether each student is present or absent', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    const lea = await choicesOf('PETIT Léa');
    const jade = await choicesOf('MOREAU Jade');

    expect(lea.present()).toBeChecked();
    expect(lea.absent()).not.toBeChecked();
    expect(jade.absent()).toBeChecked();
  });

  /** Clicks Absent, then confirms the modal as it is. */
  const confirmAbsence = async (choices: { absent: () => HTMLElement }) => {
    fireEvent.click(choices.absent());
    const dialog = await absenceDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider' }));
    return dialog;
  };

  /** The bodies of the events posted, held until `release` if given. */
  const recordPosts = (held?: Promise<void>) => {
    const bodies: EventPayload[] = [];
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        bodies.push((await request.clone().json()) as EventPayload);
        // No response: the mock handler records the event
        if (held) await held;
      }),
    );
    return bodies;
  };

  const slot = {
    register_id: MOCK_REGISTER_MORNING_ID,
    student_id: 'student-1',
    start_date: mockRegisterMorning.start_date,
    end_date: mockRegisterMorning.end_date,
  };

  /** The select of the reasons, without a name of its own in the framework. */
  const reasonSelectOf = async (dialog: HTMLElement) =>
    within(
      await within(dialog).findByRole('group', { name: 'Motif de l’absence' }),
    ).getByRole('combobox');

  const absenceDialogClosed = () =>
    waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Ajout d’une absence' }),
      ).not.toBeInTheDocument(),
    );

  it.each([
    [
      'the cancel button',
      (dialog: HTMLElement) =>
        fireEvent.click(
          within(dialog).getByRole('button', { name: 'Annuler' }),
        ),
    ],
    [
      'the close button',
      (dialog: HTMLElement) =>
        fireEvent.click(within(dialog).getByRole('button', { name: 'close' })),
    ],
    [
      'the Escape key',
      () => fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' }),
    ],
  ])(
    'leaves the student present when the modal is closed by %s',
    async (_, close) => {
      const bodies = recordPosts();
      openRegister(MOCK_REGISTER_MORNING_ID);
      const lea = await choicesOf('PETIT Léa');
      lea.absent().focus();
      fireEvent.click(lea.absent());
      const dialog = await absenceDialog();

      close(dialog);

      await absenceDialogClosed();
      expect(lea.present()).toBeChecked();
      expect(lea.absent()).toHaveFocus();
      expect(bodies).toStrictEqual([]);
    },
  );

  it('marks a student absent without reason at once, then records the absence', async () => {
    const absence = hold();
    const bodies = recordPosts(absence.held);
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');

    await confirmAbsence(lea);

    await absenceDialogClosed();
    // Before the answer of the server, still held
    await waitFor(() => expect(lea.absent()).toBeChecked());
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies).toStrictEqual([
      { ...slot, type_id: EventType.ABSENCE, reason_id: null },
    ]);
    absence.release();
    // Still absent once the register is loaded again
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(1));
    expect(lea.absent()).toBeChecked();
  });

  it('records the absence with its reason', async () => {
    const bodies = recordPosts();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    fireEvent.click(lea.absent());
    const dialog = await absenceDialog();

    fireEvent.click(await reasonSelectOf(dialog));
    fireEvent.click(
      await within(dialog).findByRole('menuitem', {
        name: 'Incident de transports',
      }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider' }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies).toStrictEqual([
      { ...slot, type_id: EventType.ABSENCE, reason_id: 3 },
    ]);
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(1));
    expect(lea.absent()).toBeChecked();
  });

  it('shows the reason on the row once the absence is confirmed, and removes it with the absence', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    const row = screen.getByTestId('presences-row-student-student-1');
    expect(within(row).queryByTestId(badgeTestId)).not.toBeInTheDocument();
    fireEvent.click(lea.absent());
    const dialog = await absenceDialog();
    fireEvent.click(await reasonSelectOf(dialog));
    fireEvent.click(
      await within(dialog).findByRole('menuitem', {
        name: 'Incident de transports',
      }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider' }));

    expect(
      await within(row).findByText('Motif : Incident de transports'),
    ).toBeInTheDocument();

    fireEvent.click(lea.present());

    await waitFor(() =>
      expect(within(row).queryByTestId(badgeTestId)).not.toBeInTheDocument(),
    );
  });

  it.each([
    ['an absence without reason', null, 'Absence sans motif'],
    ['the multiple reasons as no reason', -1, 'Absence sans motif'],
    ['a reason hidden since then', 4, 'Motif : Ancien motif'],
    ['a system reason', -2, 'Motif : Présence dans l’établissement'],
  ])('shows on the row %s', async (_, reasonId, text) => {
    eventsOf('student-5')[0]!.reason_id = reasonId;

    openRegister(MOCK_REGISTER_MORNING_ID);

    const row = await screen.findByTestId('presences-row-student-student-5');
    expect(await within(row).findByTestId(badgeTestId)).toHaveTextContent(text);
  });

  it('shows no reason on the row when the reasons cannot be read', async () => {
    let requests = 0;
    server.use(
      http.get(`${baseUrl}/reasons`, () => {
        requests++;
        return new HttpResponse(null, { status: 403 });
      }),
    );
    eventsOf('student-5')[0]!.reason_id = 1;

    openRegister(MOCK_REGISTER_MORNING_ID);

    const row = await screen.findByTestId('presences-row-student-student-5');
    await waitFor(() => expect(requests).toBeGreaterThan(0));
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(within(row).queryByTestId(badgeTestId)).not.toBeInTheDocument();
  });

  it('only lists the reasons that are not hidden', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    fireEvent.click(lea.absent());
    const dialog = await absenceDialog();

    fireEvent.click(await reasonSelectOf(dialog));

    const reasons = await within(dialog).findAllByRole('menuitem');
    expect(reasons.map(({ textContent }) => textContent)).toStrictEqual([
      'Maladie de l’enfant',
      'Réunion solennelle de famille',
      'Incident de transports',
      'Déplacement familial de longue durée à l’étranger pour raisons exceptionnelles',
    ]);
  });

  it('hides the reason when the user cannot read the reasons', async () => {
    server.use(
      http.get(
        `${baseUrl}/reasons`,
        () => new HttpResponse(null, { status: 403 }),
      ),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    fireEvent.click(lea.absent());
    const dialog = await absenceDialog();

    await waitFor(() =>
      expect(
        within(dialog).queryByRole('group', { name: 'Motif de l’absence' }),
      ).not.toBeInTheDocument(),
    );
  });

  const editDialog = () =>
    screen.findByRole('dialog', { name: 'Modification d’une absence' });

  const editDialogClosed = () =>
    waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Modification d’une absence' }),
      ).not.toBeInTheDocument(),
    );

  const recordReasonChanges = () => {
    const bodies: EventsReasonPayload[] = [];
    server.use(
      http.put(`${baseUrl}/events/reason`, async ({ request }) => {
        bodies.push((await request.clone().json()) as EventsReasonPayload);
      }),
    );
    return bodies;
  };

  it('reopens the modal of an absent student with the reason of its absence', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    fireEvent.click(lea.absent());
    const added = await absenceDialog();
    fireEvent.click(await reasonSelectOf(added));
    fireEvent.click(
      await within(added).findByRole('menuitem', {
        name: 'Incident de transports',
      }),
    );
    fireEvent.click(within(added).getByRole('button', { name: 'Valider' }));
    await absenceDialogClosed();
    await waitFor(() => expect(lea.absent()).toBeChecked());

    fireEvent.click(lea.absent());

    const select = await reasonSelectOf(await editDialog());
    await waitFor(() =>
      expect(select).toHaveTextContent('Incident de transports'),
    );
  });

  it.each([
    ['Space', ' '],
    ['Enter', 'Enter'],
  ])('reopens the modal of an absent student with %s', async (_name, key) => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const jade = await choicesOf('MOREAU Jade');

    fireEvent.keyDown(jade.absent(), { key });

    expect(await editDialog()).toBeInTheDocument();
  });

  it('opens the modal of an absent student from its reason, then gives the focus back', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const reason = await screen.findByTestId(
      'presences-button-absence-reason-student-5',
    );
    act(() => reason.focus());

    fireEvent.click(reason);

    const dialog = await editDialog();
    expect(within(dialog).getByText('Absence MOREAU Jade')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    await editDialogClosed();
    expect(reason).toHaveFocus();
  });

  it('does not open the modal with another key, nor from the present choice', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const jade = await choicesOf('MOREAU Jade');

    fireEvent.keyDown(jade.absent(), { key: 'Tab' });
    fireEvent.keyDown(jade.present(), { key: 'Enter' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('changes the reason of the absence of the student', async () => {
    const bodies = recordReasonChanges();
    const posts = recordPosts();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const jade = await choicesOf('MOREAU Jade');
    const [absence] = eventsOf('student-5');

    fireEvent.click(jade.absent());
    const dialog = await editDialog();
    fireEvent.click(await reasonSelectOf(dialog));
    fireEvent.click(
      await within(dialog).findByRole('menuitem', {
        name: 'Maladie de l’enfant',
      }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider' }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({
      events: [{ id: absence!.id, type_id: EventType.ABSENCE }],
      reasonId: 1,
      student_id: 'student-5',
      structure_id: mockRegisterMorning.structure_id,
    });
    expect(posts).toStrictEqual([]);
    expect(jade.absent()).toBeChecked();
  });

  it('records nothing when the reason of the absence is kept', async () => {
    const bodies = recordReasonChanges();
    const posts = recordPosts();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const jade = await choicesOf('MOREAU Jade');

    fireEvent.click(jade.absent());
    const dialog = await editDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider' }));

    await editDialogClosed();
    expect(bodies).toStrictEqual([]);
    expect(posts).toStrictEqual([]);
    expect(jade.absent()).toBeChecked();
  });

  it('selects no reason when the reason of the absence has been hidden since', async () => {
    const [absence] = eventsOf('student-5');
    absence!.reason_id = 4;
    openRegister(MOCK_REGISTER_MORNING_ID);
    const jade = await choicesOf('MOREAU Jade');

    fireEvent.click(jade.absent());

    const dialog = await editDialog();
    const select = await reasonSelectOf(dialog);
    fireEvent.click(select);
    // Wait for the reasons to be listed before looking for the hidden one
    await within(dialog).findByRole('menuitem', {
      name: 'Incident de transports',
    });
    expect(
      within(dialog).queryByRole('menuitem', { name: 'Ancien motif' }),
    ).not.toBeInTheDocument();
    expect(select).toHaveTextContent('Sélectionner un motif');
  });

  it('marks an absent student present again, without confirmation', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const lea = await choicesOf('PETIT Léa');
    await confirmAbsence(lea);
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(1));
    const ids = eventsOf('student-1').map(({ id }) => String(id));
    const deleted: string[] = [];
    server.use(
      http.delete(`${baseUrl}/events/:id`, ({ params }) => {
        deleted.push(params.id as string);
      }),
    );

    fireEvent.click(lea.present());

    await waitFor(() => expect(lea.present()).toBeChecked());
    await waitFor(() => expect(eventsOf('student-1')).toHaveLength(0));
    expect(deleted).toStrictEqual(ids);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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

    await confirmAbsence(lea);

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

    await confirmAbsence(lea);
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

    await confirmAbsence(lea);
    await waitFor(() => expect(lea.absent()).toBeChecked());
    fireEvent.click(lea.present());
    await waitFor(() => expect(lea.present()).toBeChecked());
    await confirmAbsence(lea);
    await waitFor(() => expect(lea.absent()).toBeChecked());
    firstAbsence.release();

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(lea.absent()).toBeChecked();
  });
});

describe('actions menu of a student', () => {
  const menuButtonOf = (name: string) =>
    screen.findByRole('button', { name: `Actions pour ${name}` });

  const latenessDialog = () =>
    screen.findByRole('dialog', { name: 'Ajout d’un retard ou départ' });

  it('opens the lateness modal from the menu, then gives the focus back', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const button = await menuButtonOf('PETIT Léa');

    fireEvent.click(button);
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Ajouter un retard' }),
    );

    expect(await latenessDialog()).toBeInTheDocument();
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(button).toHaveFocus();
  });

  it('offers to edit the lateness of a student who has one', async () => {
    const lea = mockRegisters[MOCK_REGISTER_MORNING_ID]!.students.find(
      ({ name }) => name === 'PETIT Léa',
    )!;
    lea.events = [
      mockEvent(MOCK_REGISTER_MORNING_ID, {
        id: 9600,
        type_id: EventType.LATENESS,
        start_date: '2026-10-13T08:30:00',
        end_date: '2026-10-13T08:40:00',
      }),
    ];
    openRegister(MOCK_REGISTER_MORNING_ID);

    fireEvent.click(await menuButtonOf('PETIT Léa'));

    expect(
      await screen.findByRole('menuitem', { name: 'Modifier le retard' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Ajouter un retard' }),
    ).not.toBeInTheDocument();
  });

  it('is available for an absent student and leaves the absence untouched', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);

    fireEvent.click(await menuButtonOf('MOREAU Jade'));
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Ajouter un retard' }),
    );

    await latenessDialog();
    const row = screen.getByTestId('presences-row-student-student-5');
    expect(within(row).getByLabelText('Absent')).toBeChecked();
  });
});

describe('lateness of a student', () => {
  const LEA = 'student-1';
  /** Absent in the mock register. */
  const JADE = 'student-5';
  const errorMessage = 'Erreur lors de l’enregistrement du retard';

  const studentOf = (studentId: string) =>
    mockRegisters[MOCK_REGISTER_MORNING_ID]!.students.find(
      ({ id }) => id === studentId,
    )!;
  const typesOf = (studentId: string) =>
    studentOf(studentId).events.map(({ type_id }) => type_id);

  const giveLateness = (reasonId: number | null = null) => {
    studentOf(LEA).events = [
      mockEvent(MOCK_REGISTER_MORNING_ID, {
        id: 9600,
        type_id: EventType.LATENESS,
        start_date: '2026-10-13T08:30:00',
        end_date: '2026-10-13T08:40:00',
        reason_id: reasonId,
      }),
    ];
  };

  /** Every write on the events, then recorded by the mock handlers. */
  const recordCalls = () => {
    const calls: { method: string; id?: string; body?: EventPayload }[] = [];
    server.use(
      http.post(`${baseUrl}/events`, async ({ request }) => {
        const body = (await request.clone().json()) as EventPayload;
        calls.push({ method: 'POST', body });
      }),
      http.put(`${baseUrl}/events/:id`, async ({ params, request }) => {
        const body = (await request.clone().json()) as EventPayload;
        calls.push({ method: 'PUT', id: params.id as string, body });
      }),
      http.delete(`${baseUrl}/events/:id`, ({ params }) => {
        calls.push({ method: 'DELETE', id: params.id as string });
      }),
    );
    return calls;
  };

  const openLateness = async (studentId: string) => {
    fireEvent.click(
      await screen.findByTestId(`presences-button-actions-${studentId}`),
    );
    fireEvent.click(
      await screen.findByTestId(`presences-button-lateness-${studentId}`),
    );
    const dialog = await screen.findByRole('dialog');
    return {
      dialog,
      time: () =>
        within(dialog).getByRole<HTMLInputElement>('textbox', {
          name: /^Heure d’arrivée/,
        }),
      toggle: within(dialog).getByRole('checkbox', { name: /^Retard / }),
      submit: within(dialog).getByRole('button', { name: 'Valider' }),
      reason: () =>
        within(
          within(dialog).getByRole('group', { name: 'Motif du retard' }),
        ).getByRole('combobox'),
    };
  };
  type Modal = Awaited<ReturnType<typeof openLateness>>;

  /** The masked field ignores change events; its time is given on leaving. */
  const enterTime = (modal: Modal, time: string) => {
    fireEvent.focus(modal.time());
    fireEvent.paste(modal.time(), { clipboardData: { getData: () => time } });
    fireEvent.keyDown(modal.time(), { key: 'Tab', code: 'Tab' });
    fireEvent.blur(modal.time());
  };

  const chooseReason = async (modal: Modal, name: string) => {
    fireEvent.click(modal.reason());
    fireEvent.click(
      await within(modal.dialog).findByRole('menuitem', { name }),
    );
  };

  const absentChoiceOf = (studentId: string) =>
    within(
      screen.getByTestId(`presences-row-student-${studentId}`),
    ).getByLabelText('Absent');

  const arrivalOf = (studentId: string) =>
    screen.queryByTestId(`presences-button-arrival-${studentId}`);

  it('shows the arrival time of a late student only, still present, without the reason', async () => {
    giveLateness(11);
    openRegister(MOCK_REGISTER_MORNING_ID);

    const row = await screen.findByTestId(`presences-row-student-${LEA}`);

    expect(arrivalOf(LEA)).toHaveTextContent(/^Arrivée 08:40$/);
    expect(within(row).getByLabelText('Présent')).toBeChecked();
    expect(within(row).queryByText(/Panne de réveil/)).not.toBeInTheDocument();
    expect(arrivalOf(JADE)).not.toBeInTheDocument();
  });

  it('opens the lateness from its arrival time, then gives the focus back', async () => {
    giveLateness();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const arrival = await screen.findByTestId(
      `presences-button-arrival-${LEA}`,
    );
    act(() => arrival.focus());

    fireEvent.click(arrival);

    const dialog = await screen.findByRole('dialog', {
      name: 'Modification d’un retard ou départ',
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(arrival).toHaveFocus());
  });

  it('gives the focus to the actions when the lateness is removed from its arrival time', async () => {
    giveLateness();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const arrival = await screen.findByTestId(
      `presences-button-arrival-${LEA}`,
    );
    act(() => arrival.focus());
    fireEvent.click(arrival);
    const dialog = await screen.findByRole('dialog');

    fireEvent.click(within(dialog).getByRole('checkbox', { name: /^Retard / }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider' }));

    await waitFor(() => expect(arrivalOf(LEA)).not.toBeInTheDocument());
    expect(screen.getByTestId(`presences-button-actions-${LEA}`)).toHaveFocus();
  });

  it('shows both the absence and the lateness of a student who has both', async () => {
    giveLateness();
    studentOf(LEA).events.push(
      mockEvent(MOCK_REGISTER_MORNING_ID, {
        id: 9601,
        type_id: EventType.ABSENCE,
        start_date: mockRegisterMorning.start_date,
        end_date: mockRegisterMorning.end_date,
        reason_id: null,
      }),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);

    const row = await screen.findByTestId(`presences-row-student-${LEA}`);

    expect(arrivalOf(LEA)).toBeInTheDocument();
    expect(await within(row).findByText('Absence sans motif')).toBeVisible();
  });

  it('updates the arrival time on the row, then hides it once removed', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const added = await openLateness(LEA);
    enterTime(added, '09:15');
    fireEvent.click(added.submit);
    await waitFor(() =>
      expect(arrivalOf(LEA)).toHaveTextContent('Arrivée 09:15'),
    );

    const removed = await openLateness(LEA);
    fireEvent.click(removed.toggle);
    fireEvent.click(removed.submit);

    await waitFor(() => expect(arrivalOf(LEA)).not.toBeInTheDocument());
  });

  it('cannot be confirmed without an arrival time, nor recorded by closing', async () => {
    const calls = recordCalls();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(LEA);

    expect(
      within(modal.dialog).getByText(
        'Matinée du mardi 13 octobre 2026 des CE1 A',
      ),
    ).toBeInTheDocument();
    expect(modal.toggle).toBeChecked();
    expect(modal.time()).toHaveValue('');
    expect(modal.submit).toBeDisabled();

    enterTime(modal, '09:15');
    expect(modal.submit).toBeEnabled();
    fireEvent.click(
      within(modal.dialog).getByRole('button', { name: 'Annuler' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(calls).toStrictEqual([]);
  });

  it('records the arrival time and the reason', async () => {
    const calls = recordCalls();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(LEA);
    enterTime(modal, '09:15');
    await chooseReason(modal, 'Retard de bus');

    fireEvent.click(modal.submit);

    await waitFor(() => expect(typesOf(LEA)).toStrictEqual([2]));
    expect(calls).toStrictEqual([
      {
        method: 'POST',
        body: {
          register_id: MOCK_REGISTER_MORNING_ID,
          student_id: LEA,
          type_id: EventType.LATENESS,
          start_date: mockRegisterMorning.start_date,
          end_date: '2026-10-13T09:15:00',
          reason_id: 12,
        },
      },
    ]);
  });

  it('replaces the absence, deleted once the lateness is created', async () => {
    const [absence] = studentOf(JADE).events;
    const calls = recordCalls();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(JADE);
    enterTime(modal, '09:15');

    fireEvent.click(modal.submit);

    await waitFor(() => expect(absentChoiceOf(JADE)).not.toBeChecked());
    await waitFor(() => expect(typesOf(JADE)).toStrictEqual([2]));
    expect(calls.map(({ method, id }) => [method, id])).toStrictEqual([
      ['POST', undefined],
      ['DELETE', String(absence!.id)],
    ]);
  });

  it('keeps both when the absence cannot be deleted, then retries on confirm', async () => {
    server.use(
      http.delete(
        `${baseUrl}/events/:id`,
        () => new HttpResponse(null, { status: 500 }),
        { once: true },
      ),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const first = await openLateness(JADE);
    enterTime(first, '09:15');
    fireEvent.click(first.submit);

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    await waitFor(() => expect(absentChoiceOf(JADE)).toBeChecked());
    expect(typesOf(JADE)).toStrictEqual([1, 2]);

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    const second = await openLateness(JADE);
    expect(second.time()).toHaveValue('09:15');
    fireEvent.click(second.submit);

    await waitFor(() => expect(typesOf(JADE)).toStrictEqual([2]));
    await waitFor(() => expect(absentChoiceOf(JADE)).not.toBeChecked());
  });

  it('edits the lateness, and can remove its reason', async () => {
    giveLateness(12);
    const calls = recordCalls();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(LEA);
    expect(modal.dialog).toHaveAccessibleName(
      'Modification d’un retard ou départ',
    );
    expect(modal.time()).toHaveValue('08:40');
    await waitFor(() =>
      expect(modal.reason()).toHaveTextContent('Retard de bus'),
    );

    enterTime(modal, '09:05');
    await chooseReason(modal, 'Sans motif');
    fireEvent.click(modal.submit);

    await waitFor(() =>
      expect(studentOf(LEA).events).toMatchObject([
        { id: 9600, end_date: '2026-10-13T09:05:00', reason_id: null },
      ]),
    );
    expect(calls).toMatchObject([{ method: 'PUT', id: '9600' }]);
  });

  it('sends nothing when the lateness is confirmed unchanged', async () => {
    giveLateness();
    const calls = recordCalls();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(LEA);

    fireEvent.click(modal.submit);

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(calls).toStrictEqual([]);
  });

  it('removes the lateness when it is switched off and confirmed', async () => {
    giveLateness();
    const calls = recordCalls();
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(LEA);

    fireEvent.click(modal.toggle);
    expect(within(modal.dialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(calls).toStrictEqual([]);
    fireEvent.click(modal.submit);

    await waitFor(() => expect(typesOf(LEA)).toStrictEqual([]));
    expect(calls).toStrictEqual([{ method: 'DELETE', id: '9600' }]);
  });

  it('has nothing to confirm when switched off without lateness, and keeps the entry', async () => {
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(LEA);
    enterTime(modal, '09:15');

    fireEvent.click(modal.toggle);
    expect(modal.submit).toBeDisabled();

    fireEvent.click(modal.toggle);
    expect(modal.time()).toHaveValue('09:15');
    expect(modal.submit).toBeEnabled();
  });

  it('only offers a hidden reason to the lateness that has it', async () => {
    giveLateness(MOCK_HIDDEN_LATENESS_REASON_ID);
    openRegister(MOCK_REGISTER_MORNING_ID);
    const late = await openLateness(LEA);
    await waitFor(() =>
      expect(late.reason()).toHaveTextContent('Ancien motif de retard'),
    );
    fireEvent.click(
      within(late.dialog).getByRole('button', { name: 'Annuler' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );

    const other = await openLateness('student-3');
    fireEvent.click(other.reason());
    const reasons = await within(other.dialog).findAllByRole('menuitem');
    expect(reasons.map(({ textContent }) => textContent)).toStrictEqual([
      'Sans motif',
      'Panne de réveil',
      'Retard de bus',
    ]);
  });

  it('edits with its server id a lateness changed before it is created', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const calls: string[] = [];
    server.use(
      http.post(`${baseUrl}/events`, async () => {
        calls.push('POST');
        await held;
      }),
      http.put(`${baseUrl}/events/:id`, ({ params }) => {
        calls.push(`PUT ${params.id}`);
      }),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const first = await openLateness(LEA);
    enterTime(first, '09:15');
    fireEvent.click(first.submit);
    await waitFor(() => expect(calls).toStrictEqual(['POST']));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );

    const second = await openLateness(LEA);
    enterTime(second, '09:20');
    fireEvent.click(second.submit);
    release();

    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toMatch(/^PUT \d+$/);
    await waitFor(() =>
      expect(studentOf(LEA).events).toMatchObject([
        { type_id: EventType.LATENESS, end_date: '2026-10-13T09:20:00' },
      ]),
    );
  });

  it('goes back to the previous state with an error when the server fails', async () => {
    server.use(
      http.post(
        `${baseUrl}/events`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    openRegister(MOCK_REGISTER_MORNING_ID);
    const modal = await openLateness(JADE);
    enterTime(modal, '09:15');
    fireEvent.click(modal.submit);

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    await waitFor(() => expect(absentChoiceOf(JADE)).toBeChecked());
    expect(typesOf(JADE)).toStrictEqual([1]);
  });
});
