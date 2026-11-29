// Effacer : tout le projet, un écran ou une area (PROTOTYPE). Chaque effacement passe par commitChange : Annuler le défait.
import { buildNodeIndex, createEmptyDocument, createLeafArea } from './document.js';

/**
 * Vide une area : plus de sous-areas, de module ni de widgets ; elle garde son ID, son nom, sa taille et son apparence.
 * @param {object} uiDocument document
 * @param {object} area area, modifiée sur place
 */
export function emptyArea(uiDocument, area) {
  delete area.split;
  delete area.children;
  delete area.moduleId;
  delete area.activeStates;
  delete area.overrides;
  area.widgets = [];
  area.widgetLayout ??= createLeafArea(uiDocument).widgetLayout;
}

/**
 * Vide un écran (son area racine).
 * @param {object} uiDocument document, modifié sur place
 * @param {string} screenId écran
 */
export function clearScreen(uiDocument, screenId) {
  const screen = uiDocument.screens.find((candidate) => candidate.id === screenId);
  if (screen) emptyArea(uiDocument, screen.root);
}

/**
 * Vide une area (dans un écran ou un module).
 * @param {object} uiDocument document, modifié sur place
 * @param {string} areaId area
 */
export function clearArea(uiDocument, areaId) {
  const record = buildNodeIndex(uiDocument).get(areaId);
  if (record?.kind === 'area') emptyArea(uiDocument, record.node);
}

/**
 * Remet le projet à zéro : un écran vide, un thème ; seul le nom du projet reste.
 * Les bibliothèques (modules et custom widgets, communes à tous les projets) ne sont pas touchées.
 * @param {object} uiDocument document, modifié sur place
 */
export function clearProject(uiDocument) {
  const freshDocument = createEmptyDocument();
  freshDocument.project.name = uiDocument.project.name;
  for (const key of Object.keys(uiDocument)) delete uiDocument[key];
  Object.assign(uiDocument, freshDocument);
}
