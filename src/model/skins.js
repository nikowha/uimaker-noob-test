// Skins : façon de dessiner l'UI (formes des widgets + palettes sombre / claire) (PROTOTYPE).
// Un skin par projet (project.skin). Les thèmes du projet disent s'ils sont sombres ou clairs (theme.brightness) :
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

/**
 * Skin du projet (le skin Défaut si le nom est inconnu).
 * @param {object} uiDocument document
 * @returns {{skinId: string, skin: object}} identifiant et définition
 */
export function getProjectSkin(uiDocument) {
  const skinId = BUILT_IN_SKINS[uiDocument.project?.skin] ? uiDocument.project.skin : DEFAULT_SKIN_ID;
  return { skinId, skin: BUILT_IN_SKINS[skinId] };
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

/** @returns {{value: string, label: string}[]} choix du menu Skin */
export function listSkinChoices() {
  return Object.entries(BUILT_IN_SKINS).map(([skinId, skin]) => ({ value: skinId, label: skin.name }));
}
