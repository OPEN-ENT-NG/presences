import rights from '../rights';

export interface SettingsAccessUser {
    hasWorkflow(right: string): boolean;
    functions?: { ADMIN_LOCAL?: { scope?: string[] } };
}

/**
 * The "Paramétrage" navigation entry leads to the Presences reset action in Vie scolaire settings.
 * It is shown to local admins of the selected structure holding both the reset and the 1D init rights.
 */
export function canAccessPresencesSettings(user: SettingsAccessUser, structureId: string): boolean {
    if (!user || !structureId) return false;
    const adminLocal = user.functions && user.functions.ADMIN_LOCAL;
    const admlScope: string[] = (adminLocal && adminLocal.scope) || [];
    return user.hasWorkflow(rights.workflow.presencesInitReset)
        && user.hasWorkflow(rights.workflow.initSettings1D)
        && admlScope.indexOf(structureId) !== -1;
}
