// Barre en haut de la fenêtre centrale. Menu « Afficher » : page d'une pile de pages ou état d'un module, pour la vue seulement (PROTOTYPE).
// Les choix sont dans appState.viewChoices : ni sauvegardés, ni exportés, ni dans Annuler.
import { createElement } from '../utils/dom.js';
import { appState, notifyChange } from '../model/store.js';
import { buildNodeIndex } from '../model/document.js';
import { createSelectElement } from './fields.js';
import { getIconSvg } from '../render/iconLibrary.js';

/** Outils du canevas : ce que fait un glisser sur un widget. */
const WIDGET_TOOLS = [
  { value: 'move', icon: 'move', title: 'Déplacer : glisser un widget le déplace (outil par défaut pour un nouveau widget)' },
  { value: 'resize', icon: 'scaling', title: 'Redimensionner : glisser un widget change sa taille (coin bas-droit), poignées visibles' },
];

/** Valeur du menu pour « les états réglés sur l'instance ». */
const INSTANCE_STATES_VALUE = 'instance';
/** Valeur du menu pour « aucun état ». */
const NORMAL_STATE_VALUE = 'normal';

let barElement = null;
/** Sélection déjà révélée : une page choisie ensuite dans le menu n'est pas remplacée. */
let lastRevealedSelectionId = null;

/**
 * Remonte d'un nœud vers ses parents.
 * @param {Map<string, object>} nodeIndex index
 * @param {string} nodeId départ
 * @returns {object[]} enregistrements, du nœud vers l'écran
 */
function listAncestorRecords(nodeIndex, nodeId) {
  const records = [];
  let record = nodeIndex.get(nodeId);
  while (record && records.length < 200) {
    records.push(record);
    record = record.parent?.id ? nodeIndex.get(record.parent.id) : null;
  }
  return records;
}

/**
 * Indique si un nœud est une instance de module (widget ou area) dont le module a des états.
 * @param {object} uiDocument document
 * @param {object} node nœud
 * @returns {boolean} vrai si oui
 */
function isInstanceWithStates(uiDocument, node) {
  const isInstance = node.type === 'moduleInstance' || (!node.type && Boolean(node.moduleId));
  return isInstance && (uiDocument.modules?.[node.moduleId]?.states?.length ?? 0) > 0;
}

/**
 * Cherche ce que le menu « Afficher » peut changer pour la sélection : le plus proche gagne.
 * @param {object} uiDocument document
 * @param {Map<string, object>} nodeIndex index
 * @param {string|null} selectedId sélection
 * @returns {{kind: 'pages'|'states', node: object}|null} pile de pages ou instance, ou rien
 */
export function findViewContext(uiDocument, nodeIndex, selectedId) {
  if (!selectedId) return null;
  for (const record of listAncestorRecords(nodeIndex, selectedId)) {
    const { node } = record;
    if (node.type === 'pageStack' && node.children?.length) return { kind: 'pages', node };
    const controlledNode = node.content?.controlsPageStack ? nodeIndex.get(node.content.controlsPageStack)?.node : null;
    if (controlledNode?.type === 'pageStack' && controlledNode.children?.length) return { kind: 'pages', node: controlledNode };
    if (isInstanceWithStates(uiDocument, node)) return { kind: 'states', node };
  }
  return null;
}

/**
 * Montre les pages qui contiennent la sélection (choisie dans l'arbre, par exemple), une fois par sélection.
 * @param {Map<string, object>} nodeIndex index
 */
function revealSelection(nodeIndex) {
  const { selectedId, viewChoices } = appState;
  if (selectedId === lastRevealedSelectionId) return;
  lastRevealedSelectionId = selectedId;
  if (!selectedId) return;
  let childNode = null;
  for (const { node } of listAncestorRecords(nodeIndex, selectedId)) {
    if (node.type === 'pageStack' && childNode) {
      const pageIndex = node.children.indexOf(childNode);
      if (pageIndex >= 0) viewChoices.pages.set(node.id, pageIndex);
    }
    childNode = node;
  }
}

/**
 * Page montrée d'une pile : celle choisie dans le menu, sinon la page de départ.
 * @param {object} pageStack pile de pages
 * @returns {number} index
 */
function getShownPageIndex(pageStack) {
  return appState.viewChoices.pages.get(pageStack.id) ?? pageStack.content?.activeIndex ?? 0;
}

/**
 * Menu des pages d'une pile.
 * @param {object} pageStack pile de pages
 * @returns {HTMLElement[]} éléments
 */
function createPagesControls(pageStack) {
  const startIndex = pageStack.content?.activeIndex ?? 0;
  const choices = pageStack.children.map((page, pageIndex) => ({ value: String(pageIndex),
    label: `Page ${pageIndex + 1} · ${page.name}${pageIndex === startIndex ? ' (départ)' : ''}` }));
  return [
    createSelectElement(String(Math.min(getShownPageIndex(pageStack), pageStack.children.length - 1)), choices, (value) => {
      appState.viewChoices.pages.set(pageStack.id, Number(value));
      notifyChange();
    }),
    createElement('span', { className: 'view-bar-label', text: `Pile ${pageStack.name}` }),
  ];
}

/**
 * Menu des états d'une instance de module.
 * @param {object} instance instance (widget ou area)
 * @returns {HTMLElement[]} éléments
 */
function createStatesControls(instance) {
  const module = appState.uiDocument.modules[instance.moduleId];
  const chosenStates = appState.viewChoices.states.get(instance.id);
  const currentValue = !chosenStates ? INSTANCE_STATES_VALUE : chosenStates.length === 0 ? NORMAL_STATE_VALUE : chosenStates[0];
  const instanceStateNames = module.states.filter((state) => instance.activeStates?.includes(state.id)).map((state) => state.name);
  const choices = [{ value: INSTANCE_STATES_VALUE, label: `Comme réglé (${instanceStateNames.join(', ') || 'normal'})` }, { value: NORMAL_STATE_VALUE, label: 'Normal' },
    ...module.states.map((state) => ({ value: state.id, label: `État : ${state.name}` }))];
  return [
    createSelectElement(currentValue, choices, (value) => {
      if (value === INSTANCE_STATES_VALUE) appState.viewChoices.states.delete(instance.id);
      else appState.viewChoices.states.set(instance.id, value === NORMAL_STATE_VALUE ? [] : [value]);
      notifyChange();
    }),
    createElement('span', { className: 'view-bar-label', text: `${instance.name} (module ${module.name})` }),
  ];
}

/** Redessine la barre (appelé avant chaque rendu du canevas). */
export function renderViewBar() {
  if (!barElement) return;
  const { uiDocument, selectedId, viewChoices } = appState;
  const nodeIndex = buildNodeIndex(uiDocument);
  revealSelection(nodeIndex);
  const viewContext = findViewContext(uiDocument, nodeIndex, selectedId);
  const hasChoices = viewChoices.pages.size + viewChoices.states.size > 0;
  const controls = viewContext?.kind === 'pages' ? createPagesControls(viewContext.node)
    : viewContext?.kind === 'states' ? createStatesControls(viewContext.node)
      : [Object.assign(createSelectElement('', [{ value: '', label: '' }], () => {}), { disabled: true, title: 'Sélectionne une pile de pages, des onglets qui la pilotent, ou un module à états' })];
  barElement.replaceChildren(...[
    createElement('span', { className: 'view-bar-title', text: 'Afficher' }),
    ...controls,
    viewContext ? createElement('button', { text: 'Reset', attributes: { type: 'button', title: 'Remet les pages de départ et les états réglés', disabled: !hasChoices }, on: { click: () => {
      viewChoices.pages.clear();
      viewChoices.states.clear();
      lastRevealedSelectionId = selectedId;
      notifyChange();
    } } }) : null,
    createElement('span', { className: 'view-bar-spacer' }),
    createElement('span', { className: 'view-bar-separator' }),
    createElement('button', {
      className: `view-bar-tool${appState.areOutlinesVisible ? ' is-outline-active' : ''}`, html: getIconSvg('lucide:square-dashed'),
      attributes: { type: 'button', title: appState.areOutlinesVisible ? 'Masquer les contours des areas et des conteneurs' : 'Afficher les contours des areas et des conteneurs (pointillés verts, édition seulement)', 'aria-pressed': String(appState.areOutlinesVisible) },
      on: { click: () => { appState.areOutlinesVisible = !appState.areOutlinesVisible; notifyChange(); } },
    }),
    createElement('span', { className: 'view-bar-separator' }),
    ...WIDGET_TOOLS.map((tool) => createElement('button', {
      className: `view-bar-tool${appState.widgetTool === tool.value ? ' is-active' : ''}`, html: getIconSvg(`lucide:${tool.icon}`),
      attributes: { type: 'button', title: tool.title, 'aria-pressed': String(appState.widgetTool === tool.value) },
      on: { click: () => { appState.widgetTool = tool.value; notifyChange(); } },
    })),
  ].filter(Boolean));
}

/**
 * Crée la barre.
 * @returns {HTMLElement} barre
 */
export function createViewBar() {
  barElement = createElement('div', { className: 'view-bar', attributes: { title: 'Ce choix change seulement la vue : il n\'est ni sauvegardé ni exporté' } });
  return barElement;
}
