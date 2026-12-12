// Éditeur de liste ligne par ligne : une ligne par entrée (choix ●, réglages, ↑ ↓, supprimer) et un bouton « + Ajouter » (PROTOTYPE).
import { createElement } from '../utils/dom.js';
import { getIconSvg } from '../render/iconLibrary.js';
import { openIconPickerWindow } from './iconPickerWindow.js';

/**
 * Normalise une référence d'icône tapée : « star » devient « lucide:star », vide reste vide.
 * @param {string} typedText texte tapé
 * @returns {string} référence
 */
export function normalizeIconReference(typedText) {
  const trimmedText = typedText.trim();
  if (!trimmedText) return '';
  return trimmedText.includes(':') ? trimmedText : `lucide:${trimmedText}`;
}

/**
 * Petit bouton icône de l'éditeur.
 * @param {string} iconName nom Lucide
 * @param {string} title infobulle
 * @param {() => void} onClick action
 * @param {boolean} [isDisabled] grisé
 * @returns {HTMLElement} bouton
 */
function createSmallButton(iconName, title, onClick, isDisabled = false) {
  return createElement('button', {
    className: 'list-editor-button', html: getIconSvg(`lucide:${iconName}`),
    attributes: { type: 'button', title, 'aria-label': title, disabled: isDisabled }, on: { click: onClick },
  });
}

/**
 * Case d'une entrée : texte, ou icône (bouton aperçu qui ouvre le choix d'icône + nom).
 * @param {object} cellDefinition { kind: 'text'|'icon', placeholder }
 * @param {string} value valeur affichée
 * @param {(newValue: string) => void} onCommit validation
 * @returns {HTMLElement} case
 */
function createCell(cellDefinition, value, onCommit) {
  const inputElement = createElement('input', {
    className: 'list-editor-input', attributes: { type: 'text', placeholder: cellDefinition.placeholder ?? '', 'aria-label': cellDefinition.placeholder ?? '' },
    on: { change: () => onCommit(cellDefinition.kind === 'icon' ? normalizeIconReference(inputElement.value) : inputElement.value) },
  });
  inputElement.value = value ?? '';
  if (cellDefinition.kind !== 'icon') return inputElement;
  return createElement('span', { className: 'list-editor-icon-cell' }, [
    createElement('button', {
      className: 'list-editor-icon-button', html: value ? getIconSvg(value) : getIconSvg('lucide:image-plus'),
      attributes: { type: 'button', title: 'Choisir une icône', 'aria-label': 'Choisir une icône' },
      on: { click: () => openIconPickerWindow(value ?? '', onCommit) },
    }),
    inputElement,
  ]);
}

/**
 * Crée l'éditeur de liste.
 * @param {object} editorOptions options
 * @param {string} editorOptions.label titre au-dessus de la liste
 * @param {any[]} editorOptions.entries entrées (chaînes, objets ou tableaux)
 * @param {object[]} editorOptions.cells cases de chaque ligne { kind: 'text'|'icon', placeholder, header? } (plus de 2 cases : ligne sur deux étages)
 * @param {(entry: any, cellIndex: number) => string} editorOptions.readCell lit une case
 * @param {(entry: any, cellIndex: number, value: string) => any} editorOptions.writeCell renvoie l'entrée modifiée (copie)
 * @param {(entryCount: number) => any} editorOptions.createEntry nouvelle entrée
 * @param {number|null} [editorOptions.selectedIndex] entrée choisie (null = pas de colonne ●)
 * @param {boolean} [editorOptions.allowsNoSelection] un appui sur le ● actif enlève le choix (-1)
 * @param {string} [editorOptions.selectionTitle] infobulle du ●
 * @param {(entries: any[], selectedIndex: number|null) => void} editorOptions.onCommit enregistre la liste et le choix
 * @returns {HTMLElement} éditeur
 */
export function createListEditor(editorOptions) {
  const { label, entries, cells, readCell, writeCell, createEntry, selectedIndex = null, allowsNoSelection = false, selectionTitle = 'Entrée choisie', onCommit } = editorOptions;
  const hasSelection = selectedIndex !== null;
  const gridColumns = `${hasSelection ? '24px ' : ''}${cells.map((cell) => (cell.kind === 'icon' ? 'minmax(70px, 0.8fr)' : 'minmax(0, 1fr)')).join(' ')} auto`;
  /**
   * Enregistre une liste modifiée ; le choix suit l'entrée choisie.
   * @param {any[]} newEntries entrées
   * @param {number|null} newSelectedIndex choix
   */
  const commit = (newEntries, newSelectedIndex = selectedIndex) => onCommit(newEntries, hasSelection ? Math.min(newSelectedIndex, newEntries.length - 1) : null);
  /**
   * Échange deux entrées voisines.
   * @param {number} entryIndex entrée
   * @param {number} direction -1 (monter) ou 1 (descendre)
   */
  const moveEntry = (entryIndex, direction) => {
    const targetIndex = entryIndex + direction;
    const newEntries = [...entries];
    [newEntries[entryIndex], newEntries[targetIndex]] = [newEntries[targetIndex], newEntries[entryIndex]];
    const followedIndex = selectedIndex === entryIndex ? targetIndex : selectedIndex === targetIndex ? entryIndex : selectedIndex;
    commit(newEntries, followedIndex);
  };
  /** @param {number} entryIndex entrée à supprimer */
  const deleteEntry = (entryIndex) => {
    const newEntries = entries.filter((_, candidateIndex) => candidateIndex !== entryIndex);
    let followedIndex = selectedIndex;
    if (hasSelection && selectedIndex > entryIndex) followedIndex = selectedIndex - 1;
    else if (hasSelection && selectedIndex === entryIndex) followedIndex = allowsNoSelection ? -1 : 0;
    commit(newEntries, followedIndex);
  };

  /** @returns {HTMLElement} bouton « + Ajouter » (nouvelle entrée en bas) */
  const createAddButton = () => createElement('button', {
    className: 'list-editor-add', html: `${getIconSvg('lucide:plus')}<span>Ajouter</span>`, attributes: { type: 'button' },
    on: { click: () => commit([...entries, createEntry(entries.length)], hasSelection && selectedIndex < 0 && !allowsNoSelection ? 0 : selectedIndex) },
  });
  const isStacked = cells.length > 2;
  const createActions = (entryIndex) => createElement('span', { className: 'list-editor-actions' }, [
    createSmallButton('arrow-up', 'Monter', () => moveEntry(entryIndex, -1), entryIndex === 0),
    createSmallButton('arrow-down', 'Descendre', () => moveEntry(entryIndex, 1), entryIndex === entries.length - 1),
    createSmallButton('trash', 'Supprimer cette entrée', () => deleteEntry(entryIndex)),
  ]);
  const createChoiceButton = (entryIndex) => {
    const isSelected = entryIndex === selectedIndex;
    return createElement('button', {
      className: `list-editor-choice${isSelected ? ' is-active' : ''}`, text: isSelected ? '●' : '○',
      attributes: { type: 'button', title: selectionTitle, 'aria-pressed': String(isSelected) },
      on: { click: () => commit(entries, isSelected ? (allowsNoSelection ? -1 : entryIndex) : entryIndex) },
    });
  };
  const createCells = (entry, entryIndex) => cells.map((cell, cellIndex) => createCell(cell, readCell(entry, cellIndex),
    (newValue) => commit(entries.map((candidate, candidateIndex) => (candidateIndex === entryIndex ? writeCell(candidate, cellIndex, newValue) : candidate)))));

  if (isStacked) {
    const cellColumns = `repeat(${cells.length}, minmax(0, 1fr))`;
    return createElement('div', { className: 'list-editor' }, [
      createElement('div', { className: 'list-editor-title', text: label }),
      ...entries.map((entry, entryIndex) => createElement('div', { className: `list-editor-block${hasSelection && entryIndex === selectedIndex ? ' is-chosen' : ''}` }, [
        createElement('div', { className: 'list-editor-block-top' }, [
          hasSelection ? createChoiceButton(entryIndex) : null,
          createElement('span', { className: 'list-editor-block-name', text: `Ligne ${entryIndex + 1}` }),
          createActions(entryIndex),
        ].filter(Boolean)),
        createElement('div', { className: 'list-editor-row is-header', attributes: { style: `grid-template-columns: ${cellColumns}` } },
          cells.map((cell) => createElement('span', { className: 'list-editor-header', text: cell.header ?? '' }))),
        createElement('div', { className: 'list-editor-row', attributes: { style: `grid-template-columns: ${cellColumns}` } }, createCells(entry, entryIndex)),
      ])),
      entries.length === 0 ? createElement('div', { className: 'panel-hint', text: 'Aucune entrée.' }) : null,
      createAddButton(),
    ].filter(Boolean));
  }

  const hasHeaders = cells.some((cell) => cell.header);
  const headerRow = hasHeaders ? createElement('div', { className: 'list-editor-row is-header', attributes: { style: `grid-template-columns: ${gridColumns}` } }, [
    hasSelection ? createElement('span') : null,
    ...cells.map((cell) => createElement('span', { className: 'list-editor-header', text: cell.header ?? '' })),
    createElement('span'),
  ].filter(Boolean)) : null;

  const entryRows = entries.map((entry, entryIndex) => {
    const isSelected = hasSelection && entryIndex === selectedIndex;
    return createElement('div', { className: `list-editor-row${isSelected ? ' is-chosen' : ''}`, attributes: { style: `grid-template-columns: ${gridColumns}` } }, [
      hasSelection ? createChoiceButton(entryIndex) : null,
      ...createCells(entry, entryIndex),
      createActions(entryIndex),
    ].filter(Boolean));
  });

  return createElement('div', { className: 'list-editor' }, [
    createElement('div', { className: 'list-editor-title', text: label }),
    headerRow,
    ...entryRows,
    entries.length === 0 ? createElement('div', { className: 'panel-hint', text: 'Aucune entrée.' }) : null,
    createAddButton(),
  ].filter(Boolean));
}
