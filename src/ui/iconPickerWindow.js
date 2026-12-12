// Fenêtre de choix d'une icône (recherche anglais / français dans Lucide), ouverte depuis une ligne de liste (PROTOTYPE).
import { createElement } from '../utils/dom.js';
import { getIconSvg, isIconLibraryLoaded, loadIconLibrary, searchIcons } from '../render/iconLibrary.js';

const MAXIMUM_RESULTS = 240;

let windowElement = null;
let lastSearchText = '';

/** Ferme la fenêtre. */
export function closeIconPickerWindow() {
  windowElement?.remove();
  windowElement = null;
}

/** @returns {boolean} vrai si la fenêtre est ouverte */
export function isIconPickerWindowOpen() {
  return windowElement !== null;
}

/**
 * Ouvre la fenêtre : un tap sur une icône la choisit et ferme la fenêtre.
 * @param {string} currentReference icône actuelle (« lucide:nom » ou vide)
 * @param {(iconReference: string) => void} onChoose reçoit « lucide:nom », ou '' pour « Aucune icône »
 */
export function openIconPickerWindow(currentReference, onChoose) {
  closeIconPickerWindow();
  const choose = (iconReference) => { closeIconPickerWindow(); onChoose(iconReference); };
  const countElement = createElement('div', { className: 'panel-hint' });
  const resultsHost = createElement('div', { className: 'icon-grid is-picker' });
  const fillResults = () => {
    if (!isIconLibraryLoaded()) { countElement.textContent = 'Chargement des icônes…'; return; }
    const iconNames = searchIcons(lastSearchText, MAXIMUM_RESULTS);
    resultsHost.replaceChildren(...iconNames.map((iconName) => createElement('button', {
      className: `icon-cell${currentReference === `lucide:${iconName}` ? ' is-current' : ''}`, html: getIconSvg(`lucide:${iconName}`),
      attributes: { type: 'button', title: iconName }, on: { click: () => choose(`lucide:${iconName}`) },
    })));
    countElement.textContent = iconNames.length >= MAXIMUM_RESULTS ? `${MAXIMUM_RESULTS}+ résultats : précise la recherche` : `${iconNames.length} résultat(s)`;
  };
  const searchInput = createElement('input', { attributes: { type: 'search', placeholder: 'Rechercher (anglais ou français)…' },
    on: { input: () => { lastSearchText = searchInput.value; fillResults(); } } });
  searchInput.value = lastSearchText;
  windowElement = createElement('div', { className: 'projects-backdrop', on: { pointerdown: (pointerEvent) => { if (pointerEvent.target === windowElement) closeIconPickerWindow(); } } }, [
    createElement('div', { className: 'projects-window is-small', attributes: { role: 'dialog', 'aria-label': 'Choisir une icône' } }, [
      createElement('div', { className: 'projects-header' }, [createElement('h2', { text: 'Choisir une icône' }),
        createElement('button', { text: 'Fermer', attributes: { type: 'button' }, on: { click: closeIconPickerWindow } })]),
      createElement('div', { className: 'projects-body' }, [
        createElement('div', { className: 'icon-picker-top' }, [
          searchInput,
          createElement('button', { text: 'Aucune icône', attributes: { type: 'button', disabled: !currentReference }, on: { click: () => choose('') } }),
        ]),
        countElement, resultsHost,
        createElement('div', { className: 'panel-hint', text: 'Icônes Lucide (licence ISC).' }),
      ]),
    ]),
  ]);
  document.body.append(windowElement);
  fillResults();
  if (!isIconLibraryLoaded()) loadIconLibrary().then(() => { if (windowElement) fillResults(); }).catch(() => { countElement.textContent = 'Icônes introuvables.'; });
  // Pas de clavier qui s'ouvre tout seul sur iPad : focus seulement à la souris.
  if (window.matchMedia('(pointer: fine)').matches) searchInput.focus();
}
