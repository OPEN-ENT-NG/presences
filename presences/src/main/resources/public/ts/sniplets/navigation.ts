import {Me, model} from 'entcore';
import rights from '../rights';
import incidentsRights from '@incidents/rights'
import massmailingRights from '@massmailing/rights';
import statisticsRights from '@statistics/rights';
import {PreferencesUtils} from "@common/utils";
import {IStructure} from "@common/model";
import {canAccessPresencesSettings} from '../utilities/settings-access';

declare let window: any;

console.log('Sniplet Navigation');

interface Structure {
    id: string;
    name: string;
}

function initStructures(): Structure[] {
    const {structures, structureNames} = model.me;
    const values = [];
    for (let i = 0; i < structures.length; i++) {
        if (window.structures.indexOf(structures[i]) !== -1) {
            values.push({id: structures[i], name: structureNames[i]});
        }
    }
    return values;
}

function hasRight(right: string): boolean {
    return model.me.hasWorkflow(rights.workflow[right]);
}

export const navigation = {
    title: 'sniplet.navigation.title',
    description: 'sniplet.navigation.description',
    public: false,
    controller: {
        init: async function () {
            this.structures = initStructures();
            this.menu = {
                structure: null,
                hovered: '',
                active: '',
                timeout: null
            };

            let preferenceStructure: Structure = window.structure ? window.structure : await Me.preference(PreferencesUtils.PREFERENCE_KEYS.PRESENCE_STRUCTURE);
            let preferenceStructureId: string = preferenceStructure ? preferenceStructure.id : null;
            let structure: IStructure = this.structures.length > 1 && preferenceStructureId ?
                this.structures.find((s: IStructure) => s.id === preferenceStructureId) : this.structures[0];
            this.menu.structure = structure;
            await this.setStructure(structure);

            this.$apply();
        },
        setStructure: async function (structure: Structure) {
            if (!!structure) {
                window.structure = structure;
                this.menu.structure = structure;
                await PreferencesUtils.updateStructure(structure);
                this.$apply();
            }
        },
        hoverIn: function (menuItem) {
            this.menu.hovered = menuItem;
            window.clearTimeout(this.menu.timeout);
        },
        hoverOut: function () {
            this.menu.timeout = setTimeout(() => {
                this.menu.hovered = '';
                this.$apply();
            }, 250);
        },
        getCurrentState: () => {
            const res = window.location.hash.split('/');
            return (res !== null && res.length > 1) ? res[1] : '';
        },
        getCurrentPathState: () => {
            const res = window.location.pathname.split('/');
            return (res !== null && res.length > 1) ? res[1] : '';
        },
        hasRight: (right) => {
            return model.me.hasWorkflow(rights.workflow[right]);
        },
        hasIncidentRight: (right) => {
            return model.me.hasWorkflow(incidentsRights.workflow[right]);
        },
        hasMassmailingRight: (right) => {
            return model.me.hasWorkflow(massmailingRights.workflow[right]);
        },
        hasStatisticsRight: right => {
            return model.me.hasWorkflow(statisticsRights.workflow[right]);
        },
        canAccessSettings: function (): boolean {
            return canAccessPresencesSettings(model.me, this.menu.structure && this.menu.structure.id);
        },
        getSettingsUrl: function (): string {
            const structureId: string = this.menu.structure ? encodeURIComponent(this.menu.structure.id) : '';
            return `/viescolaire#/viescolaire/accueil?filter=presences&structureId=${structureId}`;
        },
        hasOneOfEventTabRight: () : boolean => {
            return hasRight('readEvent') || hasRight('readEventRestricted') || hasRight('widget_alerts') ||
                hasRight('manageStatementAbsences') || hasRight('manageStatementAbsencesRestricted') ||
                hasRight('readExemption') || hasRight('readExemptionRestricted') || hasRight('manageCollectiveAbsences');
        },
    }
};
