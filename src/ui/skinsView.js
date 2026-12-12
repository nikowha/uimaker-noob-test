// Fenêtre de droite, section « Skins » : choisir, dupliquer, régler, exporter / importer un skin (PROTOTYPE).
import { createElement, pickTextFile, saveFile } from '../utils/dom.js';
import { appState, commitChange } from '../model/store.js';
import { createId } from '../model/document.js';
import {
  BUILT_IN_SKINS, createSkinFileText, deleteSkin, duplicateSkin, getProjectSkin, isBuiltInSkin, listSkinChoices, parseSkinFile,
  SKIN_PALETTE_KEYS, SKIN_RULE_CHOICES,
} from '../model/skins.js';
import { createButtonRow, createNumberField, createPanelSection, createSelectField, createTextField } from './fields.js';

/** Libellés des règles de dessin. */
const RULE_LABELS = { button: 'Boutons', field: 'Champs texte', slider: 'Curseur', checkbox: 'Case à cocher', tabs: 'Onglets', selection: 'Sélection (liste, tableau)', container: 'Conteneur' };

/** Libellés des couleurs d'une palette. */
const PALETTE_LABELS = {
  background: 'Fond', surface: 'Panneaux', control: 'Boutons / contrôles', field: 'Champs', border: 'Bords',
  textMain: 'Texte', textMuted: 'Texte discret', accent: 'Accent', selection: 'Sélection', selectionText: 'Texte sélectionné',
};

/**
 * Affiche une erreur.
 * @param {string} actionName action ratée
 * @param {Error} error erreur
 */
function reportError(actionName, error) {
  console.error(actionName, error);
  alert(`${actionName} : ${error.message}`);
}

/**
 * Duplique un skin (il devient le skin du projet).
 * @param {string} sourceSkinId skin à copier
 */
function duplicateAndUse(sourceSkinId) {
  commitChange((targetDocument) => duplicateSkin(targetDocument, sourceSkinId, (prefix) => createId(targetDocument, prefix)));
}

/**
 * Enregistre un skin dans un fichier .uimskin.
 * @param {object} skin définition
 */
function exportSkinFile(skin) {
  saveFile(`${skin.name.replace(/[^\p{L}\p{N}_-]+/gu, '_')}.uimskin`, createSkinFileText(skin), 'application/json').catch((error) => reportError('Export impossible', error));
}

/** Choisit un fichier .uimskin et l'ajoute au projet comme skin perso (il devient le skin du projet). */
async function importSkinFile() {
  try {
    const fileText = await pickTextFile();
    if (fileText === null) return;
    const importedSkin = parseSkinFile(fileText);
    commitChange((targetDocument) => {
      const createdSkinId = createId(targetDocument, 'K');
      targetDocument.skins ??= {};
      targetDocument.skins[createdSkinId] = importedSkin;
      targetDocument.project.skin = createdSkinId;
    });
  } catch (error) {
    reportError('Import impossible', error);
  }
}

/**
 * Ligne d'un skin dans la liste.
 * @param {string} skinId identifiant
 * @param {object} skin définition
 * @param {string} currentSkinId skin du projet
 * @returns {HTMLElement} ligne
 */
function createSkinRow(skinId, skin, currentSkinId) {
  const isCurrent = skinId === currentSkinId;
  const isBuiltIn = isBuiltInSkin(skinId);
  return createElement('div', { className: `list-row skin-row${isCurrent ? ' is-selected' : ''}` }, [
    createElement('span', { className: 'skin-row-name', text: isBuiltIn ? `${skin.name} (fourni)` : `${skin.name} · ${skinId}` }),
    isCurrent ? null : createElement('button', { text: 'Utiliser', attributes: { type: 'button', title: 'Devient le skin du projet' },
      on: { click: () => commitChange((targetDocument) => { targetDocument.project.skin = skinId; }) } }),
    createElement('button', { text: 'Dupliquer', attributes: { type: 'button', title: 'Copie modifiable, qui devient le skin du projet' }, on: { click: () => duplicateAndUse(skinId) } }),
    createElement('button', { text: '.uimskin', attributes: { type: 'button', title: 'Enregistrer ce skin dans un fichier (pour un autre projet)' }, on: { click: () => exportSkinFile(skin) } }),
    isBuiltIn ? null : createElement('button', { className: 'is-danger', text: '✕', attributes: { type: 'button', title: 'Supprimer ce skin' },
      on: { click: () => { if (confirm(`Supprimer le skin « ${skin.name} » ?${isCurrent ? ' Le projet repasse au skin Défaut.' : ''}`)) commitChange((targetDocument) => deleteSkin(targetDocument, skinId)); } } }),
  ].filter(Boolean));
}

/**
 * Réglages d'un skin perso : nom, formes, règles de dessin, palettes sombre et claire.
 * @param {string} skinId skin perso
 * @param {object} skin définition
 * @returns {HTMLElement[]} sections
 */
function createSkinEditor(skinId, skin) {
  /** @param {(targetSkin: object) => void} mutateSkin modification du skin */
  const updateSkin = (mutateSkin) => commitChange((targetDocument) => { if (targetDocument.skins?.[skinId]) mutateSkin(targetDocument.skins[skinId]); });
  const updateShape = (shapeKey, value) => updateSkin((targetSkin) => { if (value !== undefined && value !== '') targetSkin.shape[shapeKey] = value; });
  const paletteHeader = createElement('div', { className: 'skin-palette-row is-header' }, [
    createElement('span', { text: 'Couleur' }), createElement('span', { text: 'Sombre' }), createElement('span', { text: 'Clair' }),
  ]);
  const paletteRows = SKIN_PALETTE_KEYS.map((colorKey) => createElement('div', { className: 'skin-palette-row' }, [
    createElement('span', { text: PALETTE_LABELS[colorKey] ?? colorKey, attributes: { title: `--ui-${colorKey}` } }),
    ...['dark', 'light'].map((brightness) => {
      const colorInput = createElement('input', { attributes: { type: 'color', title: `${PALETTE_LABELS[colorKey]} (${brightness === 'dark' ? 'sombre' : 'clair'})` },
        on: { change: () => updateSkin((targetSkin) => { targetSkin.palettes[brightness][colorKey] = colorInput.value.toUpperCase(); }) } });
      colorInput.value = skin.palettes[brightness][colorKey].slice(0, 7);
      return colorInput;
    }),
  ]));
  return [
    createPanelSection(`Réglages de « ${skin.name} »`, [
      createTextField('Nom', skin.name, (newName) => updateSkin((targetSkin) => { targetSkin.name = newName.trim() || targetSkin.name; })),
      createNumberField('Arrondi', skin.shape.radius, (value) => updateShape('radius', value), { min: 0, max: 30, isInteger: true }),
      createNumberField('Arrondi panneaux', skin.shape.panelRadius, (value) => updateShape('panelRadius', value), { min: 0, max: 30, isInteger: true }),
      createNumberField('Taille du texte', skin.shape.fontSize, (value) => updateShape('fontSize', value), { min: 8, max: 24, isInteger: true }),
      createTextField('Police', skin.shape.fontFamily, (fontFamily) => updateShape('fontFamily', fontFamily.trim()), { placeholder: 'Inter, sans-serif' }),
      createElement('div', { className: 'panel-hint', text: skin.basedOn ? `Fait à partir de « ${BUILT_IN_SKINS[skin.basedOn]?.name ?? skin.basedOn} ».` : 'Skin perso.' }),
    ]),
    createPanelSection('Dessin des widgets', Object.entries(SKIN_RULE_CHOICES).map(([ruleName, choices]) => createSelectField(RULE_LABELS[ruleName] ?? ruleName, skin.rules[ruleName],
      Object.entries(choices).map(([value, label]) => ({ value, label })), (value) => updateSkin((targetSkin) => { targetSkin.rules[ruleName] = value; })))),
    createPanelSection('Couleurs (palette sombre et claire)', [
      createElement('div', { className: 'panel-hint', text: 'Le thème affiché en haut choisit la palette : chaque thème est marqué Sombre ou Clair (Thèmes et couleurs).' }),
      paletteHeader, ...paletteRows,
    ]),
  ];
}

/** @returns {HTMLElement[]} contenu de la section Skins */
export function createSkinsView() {
  const { uiDocument } = appState;
  const { skinId: currentSkinId, skin: currentSkin } = getProjectSkin(uiDocument);
  const allSkins = [...Object.entries(BUILT_IN_SKINS), ...Object.entries(uiDocument.skins ?? {})];
  return [
    createPanelSection('Skin du projet', [
      createSelectField('Skin', currentSkinId, listSkinChoices(uiDocument), (skinId) => commitChange((targetDocument) => { targetDocument.project.skin = skinId; })),
      createElement('div', { className: 'panel-hint', text: 'Un skin change le dessin des widgets (formes et couleurs), pas leur taille ni leur place. Les skins fournis ne se modifient pas : duplique-les.' }),
      createButtonRow([
        isBuiltInSkin(currentSkinId) ? { label: 'Dupliquer pour modifier', onClick: () => duplicateAndUse(currentSkinId) } : null,
        { label: 'Importer un skin (.uimskin)…', onClick: importSkinFile },
      ].filter(Boolean)),
    ]),
    createPanelSection('Tous les skins', allSkins.map(([skinId, skin]) => createSkinRow(skinId, skin, currentSkinId))),
    ...(isBuiltInSkin(currentSkinId) ? [] : createSkinEditor(currentSkinId, currentSkin)),
  ];
}
