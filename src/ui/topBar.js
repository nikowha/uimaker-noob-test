// Fenêtre du haut : projet, écrans, thème affiché, annuler / rétablir, zoom, import / export (PROTOTYPE).
import { createElement } from '../utils/dom.js';
import { appState, commitChange, notifyChange, selectNode, showScreen, stepHistory } from '../model/store.js';
import { SCREEN_PRESETS } from '../model/catalog.js';
import { createScreen } from '../model/document.js';
import { getSaveStatus, isBackupDue, retryWritableProject, saveOpenedProject, subscribeToSaveStatus } from '../model/projects.js';
import { getIconSvg } from '../render/iconLibrary.js';
import { createSelectElement } from './fields.js';
import { fitScreenInView, zoomFromButton } from './canvasView.js';
import { importFile, openProjectsWindow } from './projectsWindow.js';
import { openExportWindow } from './exportWindow.js';
import { openTestMode } from './testMode.js';
import { openClearWindow } from './clearWindow.js';
import { getProjectSkin, listSkinChoices } from '../model/skins.js';

const ZOOM_STEP = 1.25;

const SAVE_STATUS_TEXTS = {
  saved: { label: 'Enregistré', title: 'Tout est enregistré dans cet appareil' },
  pending: { label: 'Enregistre…', title: 'Enregistrement en cours' },
  failed: { label: 'Échec', title: 'Enregistrement impossible : touche pour réessayer, et exporte ton projet par sécurité' },
  readonly: { label: 'Lecture seule', title: 'Projet ouvert dans un autre onglet : ferme-le, puis touche ici' },
};

let topBarElement = null;
let projectsButton = null;
const saveStatusButton = createElement('button', { className: 'save-status', attributes: { type: 'button' }, on: { click: handleSaveStatusClick } });

/** Témoin touché : réessaie d'enregistrer, ou de passer en écriture. */
async function handleSaveStatusClick() {
  try {
    if (getSaveStatus() === 'readonly') {
      if (!(await retryWritableProject())) alert('Toujours ouvert dans un autre onglet. Ferme-le, ou duplique le projet (Projets → Dupliquer).');
    } else await saveOpenedProject();
  } catch (error) {
    console.error('handleSaveStatusClick', error);
    alert(error.message);
  }
}

/** Met à jour le témoin d'enregistrement et le rappel de sauvegarde, sans redessiner la barre. */
function updateSaveStatus() {
  const status = getSaveStatus();
  saveStatusButton.className = `save-status is-${status}`;
  saveStatusButton.title = SAVE_STATUS_TEXTS[status].title;
  saveStatusButton.setAttribute('aria-label', SAVE_STATUS_TEXTS[status].label);
  saveStatusButton.replaceChildren(createElement('span', { className: 'save-status-dot' }), createElement('span', { className: 'save-status-label', text: SAVE_STATUS_TEXTS[status].label }));
  if (!projectsButton) return;
  projectsButton.classList.toggle('is-backup-due', isBackupDue());
  projectsButton.title = isBackupDue() ? 'Projets — pense à sauvegarder ce projet dans un fichier (plus de 7 jours)' : 'Projets : ouvrir, créer, sauvegarder, versions';
}

/**
 * Bouton d'icône de la barre du haut.
 * @param {string} iconName nom Lucide
 * @param {string} title infobulle
 * @param {() => void} onClick action
 * @param {string} [label] texte à côté de l'icône
 * @returns {HTMLElement} bouton
 */
function createToolbarButton(iconName, title, onClick, label) {
  return createElement('button', { className: 'top-button', attributes: { type: 'button', title },
    on: { click: onClick } }, [createElement('span', { className: 'top-button-icon', html: getIconSvg(`lucide:${iconName}`) }), label ? createElement('span', { text: label }) : null]);
}

/**
 * Bouton des réglages de l'app : les ouvre dans la fenêtre de droite, ou les ferme.
 * @returns {HTMLElement} bouton
 */
function createSettingsButton() {
  const settingsButton = createToolbarButton('settings', appState.isAppSettingsOpen ? 'Fermer les réglages de l\'app' : 'Réglages de l\'app', () => {
    appState.isAppSettingsOpen = !appState.isAppSettingsOpen;
    if (appState.isAppSettingsOpen) document.body.classList.remove('is-right-collapsed');
    notifyChange();
  });
  settingsButton.classList.toggle('is-active', appState.isAppSettingsOpen);
  return settingsButton;
}

/**
 * Ajoute un écran depuis un préréglage.
 * @param {string} presetKey préréglage
 */
function addScreenFromPreset(presetKey) {
  let createdScreenId = null;
  commitChange((uiDocument) => {
    const screen = createScreen(uiDocument, presetKey);
    uiDocument.screens.push(screen);
    createdScreenId = screen.id;
  });
  showScreen(createdScreenId);
  selectNode(createdScreenId);
}

/** Redessine la barre du haut. */
export function renderTopBar() {
  const { uiDocument } = appState;
  const projectNameInput = createElement('input', { className: 'project-name', attributes: { type: 'text', title: 'Nom du projet' },
    on: { change: () => commitChange((targetDocument) => { targetDocument.project.name = projectNameInput.value.trim() || 'MyApp'; }) } });
  projectNameInput.value = uiDocument.project.name;
  const screenSelect = createSelectElement(appState.currentScreenId, uiDocument.screens.map((screen) => ({ value: screen.id, label: `${screen.id} · ${screen.name}` })),
    (screenId) => { showScreen(screenId); appState.selectedId = screenId; notifyChange(); });
  screenSelect.title = 'Écran affiché';
  const addScreenSelect = createSelectElement('', [{ value: '', label: '+ Écran…' }, ...SCREEN_PRESETS.map((preset) => ({ value: preset.key, label: preset.label }))],
    (presetKey) => { if (presetKey) addScreenFromPreset(presetKey); });
  addScreenSelect.title = 'Ajouter un écran avec un format prédéfini';
  const themeSelect = createSelectElement(appState.currentThemeId, Object.entries(uiDocument.themes).map(([themeId, theme]) => ({ value: themeId, label: `Thème : ${theme.name}` })),
    (themeId) => { appState.currentThemeId = themeId; notifyChange(); });
  themeSelect.title = 'Thème affiché (ne change pas le thème par défaut)';
  const skinSelect = createSelectElement(getProjectSkin(uiDocument).skinId, listSkinChoices(uiDocument).map((choice) => ({ value: choice.value, label: `Skin : ${choice.label}` })),
    (skinId) => commitChange((targetDocument) => { targetDocument.project.skin = skinId; }));
  skinSelect.title = 'Skin du projet : façon de dessiner les widgets (formes et couleurs). Sombre ou clair selon le thème affiché.';
  projectsButton = createToolbarButton('folder-open', 'Projets', openProjectsWindow, 'Projets');
  projectsButton.classList.add('projects-button');
  updateSaveStatus();
  const createSeparator = () => createElement('span', { className: 'top-separator' });
  topBarElement.replaceChildren(
    createToolbarButton('panel-left', 'Afficher / replier la fenêtre de gauche', () => document.body.classList.toggle('is-left-collapsed')),
    createSeparator(),
    createElement('span', { className: 'app-title', text: 'UImaker_noob' }),
    projectsButton,
    projectNameInput,
    saveStatusButton,
    createSeparator(),
    screenSelect, addScreenSelect, skinSelect, themeSelect,
    createSeparator(),
    createToolbarButton('undo-2', 'Annuler (Ctrl+Z)', () => stepHistory(-1)),
    createToolbarButton('redo-2', 'Rétablir (Ctrl+Y)', () => stepHistory(1)),
    createToolbarButton('eraser', 'Effacer le projet, l\'écran ou l\'area sélectionnée', openClearWindow, 'Clear'),
    createSeparator(),
    createToolbarButton('zoom-out', 'Dézoomer', () => zoomFromButton(1 / ZOOM_STEP)),
    createToolbarButton('scan', 'Cadrer l\'écran', fitScreenInView),
    createToolbarButton('zoom-in', 'Zoomer', () => zoomFromButton(ZOOM_STEP)),
    createToolbarButton(appState.areIdsVisible ? 'tag' : 'tag', appState.areIdsVisible ? 'Masquer les ID' : 'Afficher les ID',
      () => { appState.areIdsVisible = !appState.areIdsVisible; notifyChange(); }, appState.areIdsVisible ? 'ID' : 'ID off'),
    createElement('span', { className: 'top-spacer' }),
    createToolbarButton('play', 'Tester l\'UI (plein écran, manipulable, sans modifier le projet)', openTestMode, 'Tester'),
    createSeparator(),
    createToolbarButton('file-down', 'Importer un fichier (ui.json, zip exporté ou projets .uimnoob)', importFile, 'Importer'),
    createToolbarButton('file-up', 'Exporter (zip ou ui.json, pour une autre session)', openExportWindow, 'Exporter'),
    createSeparator(),
    createToolbarButton('circle-question-mark', 'Aide : paramètres des widgets et des areas (nouvel onglet)', () => window.open('./help.html', '_blank')),
    createSeparator(),
    createToolbarButton('panel-right', 'Afficher / replier la fenêtre de droite', () => document.body.classList.toggle('is-right-collapsed')),
    createSettingsButton(),
  );
}

/**
 * Crée la barre du haut.
 * @returns {HTMLElement} élément
 */
export function createTopBar() {
  topBarElement = createElement('header', { className: 'top-bar' });
  subscribeToSaveStatus(updateSaveStatus);
  return topBarElement;
}
