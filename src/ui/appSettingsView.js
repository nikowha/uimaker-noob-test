// Réglages de l'application (gardés dans l'appareil, pas dans le projet), affichés dans la fenêtre de droite (PROTOTYPE).
import { createElement } from '../utils/dom.js';
import { appSettings, DEFAULT_APP_SETTINGS, updateAppSetting } from '../model/store.js';
import { APP_VERSION } from '../version.js';
import { createButtonRow, createCheckboxField, createInfoRow, createNumberField, createPanelSection, createSelectField } from './fields.js';

/**
 * Réglages de l'application (gardés dans l'appareil, pas dans le projet).
 * @returns {HTMLElement[]} sections
 */
export function createAppSettingsView() {
  const settingDefinitions = [
    { key: 'handleSize', label: 'Taille des poignées de widget (px)', min: 8, max: 48 },
    { key: 'resizeHandleSize', label: 'Taille des poignées de redimensionnement (px)', min: 6, max: 40 },
    { key: 'scrubPixelsPerStep', label: 'Valeurs en glissant : px par pas (plus grand = plus lent)', min: 1, max: 40 },
    { key: 'snapDistance', label: 'Aimantation des bords d\x27areas (px, 0 = aucune)', min: 0, max: 40 },
  ];
  return [createPanelSection('Réglages de l\x27app', [
    createInfoRow('Version', APP_VERSION),
    createElement('div', { className: 'panel-hint', text: 'Gardés dans cet appareil. Astuce : glisse sur un libellé souligné pour changer la valeur.' }),
    ...settingDefinitions.map((settingDefinition) => createNumberField(settingDefinition.label, appSettings[settingDefinition.key],
      (newValue) => updateAppSetting(settingDefinition.key, newValue), { step: 1, min: settingDefinition.min, max: settingDefinition.max })),
    createElement('div', { className: 'panel-hint', text: 'Mode test (▶ Tester) — pour essayer sur iPad une app faite pour la souris :' }),
    createNumberField('Appui long (ms)', appSettings.longPressDuration, (newValue) => updateAppSetting('longPressDuration', newValue), { step: 10, min: 200, max: 2000 }),
    createNumberField('Double tap : délai max (ms)', appSettings.doubleTapDelay, (newValue) => updateAppSetting('doubleTapDelay', newValue), { step: 10, min: 150, max: 800 }),
    createCheckboxField('Simuler la souris avec le Pencil (aussi réglable dans la barre du test)', appSettings.simulateMouseWithPencil,
      (isChecked) => updateAppSetting('simulateMouseWithPencil', isChecked)),
    createSelectField('Pencil : double tap =', appSettings.pencilDoubleTapAs,
      [{ value: 'rightClick', label: 'Clic droit' }, { value: 'doubleClick', label: 'Double clic' }], (newValue) => updateAppSetting('pencilDoubleTapAs', newValue)),
    createSelectField('Pencil : appui long =', appSettings.pencilLongPressAs,
      [{ value: 'rightClick', label: 'Clic droit' }, { value: 'none', label: 'Rien' }], (newValue) => updateAppSetting('pencilLongPressAs', newValue)),
    createButtonRow([{ label: 'Valeurs par défaut', onClick: () => {
      for (const settingKey of Object.keys(DEFAULT_APP_SETTINGS)) updateAppSetting(settingKey, DEFAULT_APP_SETTINGS[settingKey]);
    } }]),
  ])];
}
