// Skins : façon de dessiner l'UI (formes des widgets + palettes sombre / claire) (PROTOTYPE).
// Un skin par projet (project.skin) : un skin fourni (BUILT_IN_SKINS) ou un skin perso du projet (uiDocument.skins, ID « K1 »…). Les thèmes du projet disent s'ils sont sombres ou clairs (theme.brightness) :
// le skin donne la palette qui va avec. Styles Maya et Blender : inspirés de ces logiciels (formes CSS et couleurs proches,
// rien de copié).

/** Valeurs possibles de chaque règle de dessin, avec leur libellé. */
export const SKIN_RULE_CHOICES = {
  button: { flat: 'plat (couleur des contrôles)', outlined: 'plat avec contour', accent: 'couleur d\'accent' },
  field: { outlined: 'avec contour', sunken: 'creusé, sans contour' },
  slider: { track: 'trait + poignée', filledField: 'champ rempli, valeur au centre' },
  checkbox: { rounded: 'arrondie', square: 'carrée' },
  tabs: { underline: 'soulignés', flat: 'plats, actif plus clair', raised: 'arrondis en haut' },
  selection: { tint: 'teinte légère', solid: 'ligne pleine' },
  container: { outline: 'simple contour', panel: 'panneau avec barre de titre' },
};

/** Couleurs d'une palette de skin (écrites en --ui-<nom>). */
export const SKIN_PALETTE_KEYS = ['background', 'surface', 'control', 'field', 'border', 'textMain', 'textMuted', 'accent', 'selection', 'selectionText'];

/** Skins fournis avec l'app. */
export const BUILT_IN_SKINS = {
  default: {
    name: 'Défaut',
    shape: { radius: 6, panelRadius: 8, fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', fontSize: 13 },
    rules: { button: 'accent', field: 'outlined', slider: 'track', checkbox: 'rounded', tabs: 'underline', selection: 'tint', container: 'outline' },
    palettes: {
      dark: { background: '#1C1D21', surface: '#26282E', control: '#33363D', field: '#26282E', border: '#3A3D45', textMain: '#ECEDEF', textMuted: '#9A9EA6', accent: '#4C8DFF', selection: '#4C8DFF', selectionText: '#FFFFFF' },
      light: { background: '#F4F5F7', surface: '#FFFFFF', control: '#E6E8EC', field: '#FFFFFF', border: '#D5D8DE', textMain: '#15171A', textMuted: '#646A73', accent: '#2563EB', selection: '#2563EB', selectionText: '#FFFFFF' },
    },
  },
  mayaLike: {
    name: 'Style Maya',
    shape: { radius: 2, panelRadius: 0, fontFamily: '"Segoe UI", Tahoma, system-ui, sans-serif', fontSize: 11 },
    rules: { button: 'flat', field: 'sunken', slider: 'track', checkbox: 'square', tabs: 'flat', selection: 'solid', container: 'panel' },
    palettes: {
      dark: { background: '#444444', surface: '#373737', control: '#5D5D5D', field: '#2B2B2B', border: '#2A2A2A', textMain: '#CCCCCC', textMuted: '#9A9A9A', accent: '#5285A6', selection: '#5285A6', selectionText: '#FFFFFF' },
      light: { background: '#D6D6D6', surface: '#C8C8C8', control: '#E8E8E8', field: '#F7F7F7', border: '#9E9E9E', textMain: '#1E1E1E', textMuted: '#555555', accent: '#3C78A0', selection: '#7FAED0', selectionText: '#101010' },
    },
  },
  blenderLike: {
    name: 'Style Blender',
    shape: { radius: 5, panelRadius: 6, fontFamily: 'Inter, "DejaVu Sans", system-ui, sans-serif', fontSize: 12 },
    rules: { button: 'outlined', field: 'sunken', slider: 'filledField', checkbox: 'rounded', tabs: 'raised', selection: 'solid', container: 'panel' },
    palettes: {
      dark: { background: '#303030', surface: '#3D3D3D', control: '#545454', field: '#1D1D1D', border: '#242424', textMain: '#E6E6E6', textMuted: '#A0A0A0', accent: '#4772B3', selection: '#334D80', selectionText: '#FFFFFF' },
      light: { background: '#B9B9B9', surface: '#CBCBCB', control: '#E1E1E1', field: '#F0F0F0', border: '#8C8C8C', textMain: '#141414', textMuted: '#4A4A4A', accent: '#5680C2', selection: '#9DB8E3', selectionText: '#101010' },
    },
  },
};

export const DEFAULT_SKIN_ID = 'default';

export const SKIN_FILE_FORMAT = 'uimaker-noob-skin';
export const SKIN_FILE_VERSION = '1';

/**
 * Trouve un skin : perso du projet, sinon fourni.
 * @param {object} uiDocument document
 * @param {string} skinId identifiant
 * @returns {object|null} définition
 */
export function findSkin(uiDocument, skinId) {
  return uiDocument.skins?.[skinId] ?? BUILT_IN_SKINS[skinId] ?? null;
}

/**
 * @param {string} skinId identifiant
 * @returns {boolean} vrai pour un skin fourni avec l'app (non modifiable)
 */
export function isBuiltInSkin(skinId) {
  return Object.hasOwn(BUILT_IN_SKINS, skinId);
}

/**
 * Skin du projet (le skin Défaut si l'identifiant est inconnu).
 * @param {object} uiDocument document
 * @returns {{skinId: string, skin: object}} identifiant et définition
 */
export function getProjectSkin(uiDocument) {
  const wantedSkinId = uiDocument.project?.skin;
  const skinId = wantedSkinId && findSkin(uiDocument, wantedSkinId) ? wantedSkinId : DEFAULT_SKIN_ID;
  return { skinId, skin: findSkin(uiDocument, skinId) };
}

/**
 * Complète et vérifie une définition de skin (valeurs manquantes ou inconnues = celles du skin Défaut).
 * @param {object} skinValue définition lue (fichier, import)
 * @returns {object} définition complète { name, basedOn?, shape, rules, palettes }
 */
export function normalizeSkin(skinValue) {
  const fallback = BUILT_IN_SKINS[skinValue?.basedOn] ?? BUILT_IN_SKINS[DEFAULT_SKIN_ID];
  const isColor = (value) => typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
  const shape = { ...fallback.shape };
  for (const shapeKey of ['radius', 'panelRadius', 'fontSize']) if (Number.isFinite(skinValue?.shape?.[shapeKey])) shape[shapeKey] = Math.max(0, skinValue.shape[shapeKey]);
  if (typeof skinValue?.shape?.fontFamily === 'string' && skinValue.shape.fontFamily.trim()) shape.fontFamily = skinValue.shape.fontFamily.trim();
  const rules = Object.fromEntries(Object.entries(SKIN_RULE_CHOICES).map(([ruleName, choices]) => [ruleName,
    Object.hasOwn(choices, skinValue?.rules?.[ruleName]) ? skinValue.rules[ruleName] : fallback.rules[ruleName]]));
  const palettes = Object.fromEntries(['dark', 'light'].map((brightness) => [brightness, Object.fromEntries(SKIN_PALETTE_KEYS.map((colorKey) => [colorKey,
    isColor(skinValue?.palettes?.[brightness]?.[colorKey]) ? skinValue.palettes[brightness][colorKey].toUpperCase() : fallback.palettes[brightness][colorKey]]))]));
  const normalizedSkin = { name: String(skinValue?.name ?? '').trim() || 'Skin', shape, rules, palettes };
  if (isBuiltInSkin(skinValue?.basedOn)) normalizedSkin.basedOn = skinValue.basedOn;
  return normalizedSkin;
}

/**
 * Duplique un skin dans le projet et le choisit pour le projet.
 * @param {object} uiDocument document, modifié sur place
 * @param {string} sourceSkinId skin à copier
 * @param {(prefix: string) => string} createSkinId fabrique l'ID (« K… »)
 * @returns {string} ID du nouveau skin
 */
export function duplicateSkin(uiDocument, sourceSkinId, createSkinId) {
  const sourceSkin = findSkin(uiDocument, sourceSkinId) ?? BUILT_IN_SKINS[DEFAULT_SKIN_ID];
  const createdSkinId = createSkinId('K');
  const basedOn = isBuiltInSkin(sourceSkinId) ? sourceSkinId : sourceSkin.basedOn;
  uiDocument.skins ??= {};
  uiDocument.skins[createdSkinId] = normalizeSkin({ ...JSON.parse(JSON.stringify(sourceSkin)), name: `${sourceSkin.name} (copie)`, basedOn });
  uiDocument.project.skin = createdSkinId;
  return createdSkinId;
}

/**
 * Supprime un skin perso ; le projet revient au skin Défaut s'il l'utilisait.
 * @param {object} uiDocument document, modifié sur place
 * @param {string} skinId skin perso
 */
export function deleteSkin(uiDocument, skinId) {
  if (!uiDocument.skins?.[skinId]) return;
  delete uiDocument.skins[skinId];
  if (uiDocument.project.skin === skinId) uiDocument.project.skin = DEFAULT_SKIN_ID;
}

/**
 * Skins écrits dans le ui.json exporté : les skins perso, plus le skin fourni utilisé (sous son nom, ex. « mayaLike »),
 * pour que la session qui code l'app ait toutes les règles et couleurs.
 * @param {object} uiDocument document
 * @returns {object} skins par ID
 */
export function collectExportedSkins(uiDocument) {
  const exportedSkins = JSON.parse(JSON.stringify(uiDocument.skins ?? {}));
  const { skinId, skin } = getProjectSkin(uiDocument);
  if (isBuiltInSkin(skinId)) exportedSkins[skinId] = JSON.parse(JSON.stringify(skin));
  return exportedSkins;
}

/**
 * Prépare les skins d'un document importé : les skins fournis recopiés à l'export sont retirés (l'app les a déjà),
 * les skins perso sont complétés.
 * @param {object} uiDocument document importé, modifié sur place
 */
export function normalizeDocumentSkins(uiDocument) {
  const importedSkins = uiDocument.skins ?? {};
  uiDocument.skins = {};
  for (const [skinId, skinValue] of Object.entries(importedSkins)) {
    if (/^K\d+$/.test(skinId)) uiDocument.skins[skinId] = normalizeSkin(skinValue);
  }
  if (uiDocument.project && uiDocument.project.skin && !findSkin(uiDocument, uiDocument.project.skin)) uiDocument.project.skin = DEFAULT_SKIN_ID;
}

/**
 * Texte d'un fichier .uimskin (un skin à réutiliser dans d'autres projets).
 * @param {object} skin définition
 * @returns {string} JSON
 */
export function createSkinFileText(skin) {
  return JSON.stringify({ format: SKIN_FILE_FORMAT, formatVersion: SKIN_FILE_VERSION, skin: normalizeSkin(skin) }, null, 2);
}

/**
 * Lit un fichier .uimskin.
 * @param {string} fileText contenu
 * @returns {object} définition complète
 * @throws {Error} si ce n'est pas un fichier de skin
 */
export function parseSkinFile(fileText) {
  let fileValue;
  try { fileValue = JSON.parse(fileText); } catch { throw new Error('JSON invalide'); }
  if (fileValue?.format !== SKIN_FILE_FORMAT || !fileValue.skin) throw new Error('Ce n\'est pas un fichier de skin (.uimskin)');
  return normalizeSkin(fileValue.skin);
}

/**
 * Sombre ou clair : la valeur du thème, sinon devinée d'après son nom (Light, Clair, Jour… = clair).
 * @param {object|undefined} theme thème
 * @returns {'dark'|'light'} luminosité
 */
export function getThemeBrightness(theme) {
  if (theme?.brightness === 'light' || theme?.brightness === 'dark') return theme.brightness;
  return /light|clair|jour|day|white|blanc/i.test(theme?.name ?? '') ? 'light' : 'dark';
}

/**
 * Choix du menu Skin : skins fournis, puis skins perso du projet.
 * @param {object} uiDocument document
 * @returns {{value: string, label: string}[]} choix
 */
export function listSkinChoices(uiDocument) {
  return [
    ...Object.entries(BUILT_IN_SKINS).map(([skinId, skin]) => ({ value: skinId, label: skin.name })),
    ...Object.entries(uiDocument.skins ?? {}).map(([skinId, skin]) => ({ value: skinId, label: `${skin.name} (${skinId})` })),
  ];
}
