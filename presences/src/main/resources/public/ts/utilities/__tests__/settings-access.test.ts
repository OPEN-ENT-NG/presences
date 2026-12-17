import rights from '../../rights';
import {canAccessPresencesSettings, SettingsAccessUser} from '../settings-access';

const STRUCTURE_ID = 'structure-1';

const buildUser = (workflows: string[], admlScope?: string[]): SettingsAccessUser => ({
    hasWorkflow: (right: string) => workflows.includes(right),
    functions: admlScope ? {ADMIN_LOCAL: {scope: admlScope}} : {}
});

const ALL_RIGHTS = [rights.workflow.presencesInitReset, rights.workflow.initSettings1D];

describe('canAccessPresencesSettings', () => {
    it('returns true for a local admin of the structure holding reset and 1D rights', () => {
        expect(canAccessPresencesSettings(buildUser(ALL_RIGHTS, [STRUCTURE_ID]), STRUCTURE_ID)).toBe(true);
    });

    it('returns false without the reset right', () => {
        const user = buildUser([rights.workflow.initSettings1D], [STRUCTURE_ID]);
        expect(canAccessPresencesSettings(user, STRUCTURE_ID)).toBe(false);
    });

    it('returns false without the 1D init right', () => {
        const user = buildUser([rights.workflow.presencesInitReset], [STRUCTURE_ID]);
        expect(canAccessPresencesSettings(user, STRUCTURE_ID)).toBe(false);
    });

    it('returns false when the user is not a local admin', () => {
        expect(canAccessPresencesSettings(buildUser(ALL_RIGHTS), STRUCTURE_ID)).toBe(false);
    });

    it('returns false when the user is local admin of another structure only', () => {
        const user = buildUser(ALL_RIGHTS, ['other-structure']);
        expect(canAccessPresencesSettings(user, STRUCTURE_ID)).toBe(false);
    });

    it('returns false when no structure is selected', () => {
        expect(canAccessPresencesSettings(buildUser(ALL_RIGHTS, [STRUCTURE_ID]), undefined)).toBe(false);
    });
});
