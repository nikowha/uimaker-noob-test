// Fenêtre « Clear » : effacer le projet entier, l'écran affiché ou l'area sélectionnée (PROTOTYPE).
import { createElement } from '../utils/dom.js';
import { appState, commitChange, selectNode, showScreen } from '../model/store.js';
import { buildNodeIndex } from '../model/document.js';
import { clearArea, clearProject, clearScreen } from '../model/clearing.js';
import { keepVersion } from '../model/projects.js';

let windowElement = null;

/** Ferme la fenêtre. */
export function closeClearWindow() {
  windowElement?.remove();
  windowElement = null;
}

/** @returns {boolean} vrai si la fenêtre est ouverte */
export function isClearWindowOpen() {
  return windowElement !== null;
}

/**
 * Garde une copie du projet dans ses versions avant un gros effacement (rien si impossible).
 * @param {string} versionName nom de la copie
 */
async function keepSafetyCopy(versionName) {
  try { await keepVersion('safety', versionName); } catch (error) { console.warn('keepSafetyCopy', error); }
}

/** Efface tout le projet. */
async function clearWholeProject() {
  if (!confirm(`Effacer tout le projet « ${appState.uiDocument.project.name} » ? Une copie est gardée dans ses versions (Projets), et Annuler le défait.`)) return;
  await keepSafetyCopy('Avant Clear du projet');
  if (commitChange(clearProject)) {
    showScreen(appState.uiDocument.screens[0].id);
    selectNode(null);
  }
  closeClearWindow();
}

/**
 * Ligne de la fenêtre : un bouton et ce qu'il efface.
 * @param {string} label texte du bouton
 * @param {string} hint explication
 * @param {(() => void)|null} onClick action, ou null si impossible
 * @returns {HTMLElement} ligne
 */
function createChoice(label, hint, onClick) {
  return createElement('div', { className: 'clear-choice' }, [
    createElement('button', { className: 'is-danger', text: label, attributes: { type: 'button', disabled: !onClick }, on: { click: onClick ?? (() => {}) } }),
    createElement('div', { className: 'panel-hint', text: hint }),
  ]);
}

/** Ouvre la fenêtre Clear. */
export function openClearWindow() {
  if (windowElement) return;
  const { uiDocument, selectedId, currentScreenId, editedModuleId } = appState;
  const screen = uiDocument.screens.find((candidate) => candidate.id === currentScreenId);
  const selectedRecord = selectedId ? buildNodeIndex(uiDocument).get(selectedId) : null;
  const selectedArea = selectedRecord?.kind === 'area' ? selectedRecord.node : null;
  const runAndClose = (mutateDocument) => () => { commitChange(mutateDocument); closeClearWindow(); };
  windowElement = createElement('div', { className: 'projects-backdrop' }, [createElement('div', { className: 'projects-window is-small', attributes: { role: 'dialog', 'aria-label': 'Clear' } }, [
    createElement('div', { className: 'projects-header' }, [createElement('h2', { text: 'Clear : que veux-tu effacer ?' }),
      createElement('button', { text: 'Fermer', attributes: { type: 'button' }, on: { click: closeClearWindow } })]),
    createElement('div', { className: 'projects-body' }, [
      createChoice('Tout le projet', 'Écrans, modules, styles, couleurs, menus, variables, custom widgets du projet. Il reste un écran vide ; le nom du projet et les bibliothèques (communes à tous les projets) sont gardés.', clearWholeProject),
      createChoice(editedModuleId || !screen ? 'L\'écran actuel' : `L'écran « ${screen.name} »`,
        editedModuleId ? 'Impossible pendant l\'édition d\'un module : clique d\'abord sur « Terminé ».' : 'Toutes ses areas et ses widgets. L\'écran garde son nom, sa taille et ses événements.',
        editedModuleId || !screen ? null : runAndClose((targetDocument) => clearScreen(targetDocument, screen.id))),
      createChoice(selectedArea ? `L'area « ${selectedArea.name} » (${selectedArea.id})` : 'L\'area sélectionnée',
        selectedArea ? 'Ses sous-areas et ses widgets. L\'area garde son nom, sa taille et son apparence.' : 'Sélectionne d\'abord une area (au centre ou dans l\'Arbre).',
        selectedArea ? runAndClose((targetDocument) => clearArea(targetDocument, selectedArea.id)) : null),
      createElement('div', { className: 'panel-hint', text: 'Annuler (Ctrl+Z ou la flèche en haut) remet ce qui a été effacé.' }),
    ]),
  ])]);
  document.body.append(windowElement);
}
