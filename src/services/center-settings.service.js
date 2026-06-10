const { imageSize } = require('image-size');

const centerSettingsModel = require('../models/center-settings.model');

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/;
const BRAND_LOGO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const FAVICON_MIME_TYPES = new Set(['image/png', 'image/webp']);
const ASSET_FALLBACK_URL = '/img/navbar-logo.png';
const CENTER_SETTINGS_COLOR_FIELDS = [
  'lightBg',
  'lightPanel',
  'lightPanelSoft',
  'lightText',
  'lightMuted',
  'lightLine',
  'lightPrimary',
  'lightPrimaryDark',
  'lightSidebar',
  'lightSidebarSoft',
  'lightSuccessBg',
  'lightSuccessText',
  'lightWarningBg',
  'lightWarningText',
  'lightErrorBg',
  'lightErrorText',
  'darkBg',
  'darkPanel',
  'darkPanelSoft',
  'darkText',
  'darkMuted',
  'darkLine',
  'darkPrimary',
  'darkPrimaryDark',
  'darkSidebar',
  'darkSidebarSoft',
  'darkSuccessBg',
  'darkSuccessText',
  'darkWarningBg',
  'darkWarningText',
  'darkErrorBg',
  'darkErrorText',
];
const THEME_GROUPS = [
  { key: 'bg', label: 'Fondo', field: 'Bg' },
  { key: 'panel', label: 'Panel', field: 'Panel' },
  { key: 'panel_soft', label: 'Panel suave', field: 'PanelSoft' },
  { key: 'text', label: 'Texto', field: 'Text' },
  { key: 'muted', label: 'Texto secundario', field: 'Muted' },
  { key: 'line', label: 'Linea', field: 'Line' },
  { key: 'primary', label: 'Marca', field: 'Primary' },
  { key: 'primary_dark', label: 'Marca intensa', field: 'PrimaryDark' },
  { key: 'sidebar', label: 'Sidebar base', field: 'Sidebar' },
  { key: 'sidebar_soft', label: 'Sidebar secundaria', field: 'SidebarSoft' },
  { key: 'success_bg', label: 'Exito fondo', field: 'SuccessBg' },
  { key: 'success_text', label: 'Exito texto', field: 'SuccessText' },
  { key: 'warning_bg', label: 'Warning fondo', field: 'WarningBg' },
  { key: 'warning_text', label: 'Warning texto', field: 'WarningText' },
  { key: 'error_bg', label: 'Error fondo', field: 'ErrorBg' },
  { key: 'error_text', label: 'Error texto', field: 'ErrorText' },
];
const DEFAULT_CENTER_SETTINGS = Object.freeze({
  centerName: 'Colegio Santa Gema Galgani',
  sidebarSubtitle: 'Backoffice Interno',
  loginBrandLabel: 'BackOffice Interno',
  brandLogoMimeType: null,
  brandLogoData: null,
  faviconMimeType: null,
  faviconData: null,
  lightBg: '#F3F6FB',
  lightPanel: '#FFFFFF',
  lightPanelSoft: '#EEF3FB',
  lightText: '#172033',
  lightMuted: '#64748B',
  lightLine: '#D8E0EE',
  lightPrimary: '#2356D8',
  lightPrimaryDark: '#1B44AA',
  lightSidebar: '#F1F5F9',
  lightSidebarSoft: '#E2E8F0',
  lightSuccessBg: '#E8F7EF',
  lightSuccessText: '#196A3A',
  lightWarningBg: '#FFF3DF',
  lightWarningText: '#985F0D',
  lightErrorBg: '#FDEBEC',
  lightErrorText: '#A2353A',
  darkBg: '#131A2A',
  darkPanel: '#1C2435',
  darkPanelSoft: '#202B40',
  darkText: '#E7EDF7',
  darkMuted: '#A8B3C5',
  darkLine: '#334259',
  darkPrimary: '#79A8FF',
  darkPrimaryDark: '#5D8BDF',
  darkSidebar: '#151E2F',
  darkSidebarSoft: '#101827',
  darkSuccessBg: '#1F3A31',
  darkSuccessText: '#87D4AF',
  darkWarningBg: '#3F3421',
  darkWarningText: '#F1CB86',
  darkErrorBg: '#3D2930',
  darkErrorText: '#F0A7B0',
  updatedAt: null,
});

function getUpdatedAtVersion(updatedAt) {
  if (!updatedAt) {
    return 0;
  }

  const version = new Date(updatedAt).getTime();
  return Number.isFinite(version) && version > 0 ? version : 0;
}

function mapRowToCenterSettings(row) {
  if (!row) {
    return {
      ...DEFAULT_CENTER_SETTINGS,
      brandLogoUrl: ASSET_FALLBACK_URL,
      faviconUrl: ASSET_FALLBACK_URL,
      hasBrandLogo: false,
      hasFavicon: false,
      updatedAt: null,
    };
  }

  const updatedAt = row.updated_at || null;
  const version = getUpdatedAtVersion(updatedAt);
  // El mime_type solo esta presente cuando hay imagen subida, asi que basta para
  // saber si existe sin tener que traer el BYTEA en la consulta caliente.
  const hasBrandLogo = Boolean(row.brand_logo_mime_type);
  const hasFavicon = Boolean(row.favicon_mime_type);

  return {
    centerName: row.center_name || DEFAULT_CENTER_SETTINGS.centerName,
    sidebarSubtitle: row.sidebar_subtitle || DEFAULT_CENTER_SETTINGS.sidebarSubtitle,
    loginBrandLabel: row.login_brand_label || DEFAULT_CENTER_SETTINGS.loginBrandLabel,
    brandLogoMimeType: row.brand_logo_mime_type || null,
    brandLogoData: row.brand_logo_data || null,
    faviconMimeType: row.favicon_mime_type || null,
    faviconData: row.favicon_data || null,
    lightBg: row.light_bg || DEFAULT_CENTER_SETTINGS.lightBg,
    lightPanel: row.light_panel || DEFAULT_CENTER_SETTINGS.lightPanel,
    lightPanelSoft: row.light_panel_soft || DEFAULT_CENTER_SETTINGS.lightPanelSoft,
    lightText: row.light_text || DEFAULT_CENTER_SETTINGS.lightText,
    lightMuted: row.light_muted || DEFAULT_CENTER_SETTINGS.lightMuted,
    lightLine: row.light_line || DEFAULT_CENTER_SETTINGS.lightLine,
    lightPrimary: row.light_primary || DEFAULT_CENTER_SETTINGS.lightPrimary,
    lightPrimaryDark: row.light_primary_dark || DEFAULT_CENTER_SETTINGS.lightPrimaryDark,
    lightSidebar: row.light_sidebar || DEFAULT_CENTER_SETTINGS.lightSidebar,
    lightSidebarSoft: row.light_sidebar_soft || DEFAULT_CENTER_SETTINGS.lightSidebarSoft,
    lightSuccessBg: row.light_success_bg || DEFAULT_CENTER_SETTINGS.lightSuccessBg,
    lightSuccessText: row.light_success_text || DEFAULT_CENTER_SETTINGS.lightSuccessText,
    lightWarningBg: row.light_warning_bg || DEFAULT_CENTER_SETTINGS.lightWarningBg,
    lightWarningText: row.light_warning_text || DEFAULT_CENTER_SETTINGS.lightWarningText,
    lightErrorBg: row.light_error_bg || DEFAULT_CENTER_SETTINGS.lightErrorBg,
    lightErrorText: row.light_error_text || DEFAULT_CENTER_SETTINGS.lightErrorText,
    darkBg: row.dark_bg || DEFAULT_CENTER_SETTINGS.darkBg,
    darkPanel: row.dark_panel || DEFAULT_CENTER_SETTINGS.darkPanel,
    darkPanelSoft: row.dark_panel_soft || DEFAULT_CENTER_SETTINGS.darkPanelSoft,
    darkText: row.dark_text || DEFAULT_CENTER_SETTINGS.darkText,
    darkMuted: row.dark_muted || DEFAULT_CENTER_SETTINGS.darkMuted,
    darkLine: row.dark_line || DEFAULT_CENTER_SETTINGS.darkLine,
    darkPrimary: row.dark_primary || DEFAULT_CENTER_SETTINGS.darkPrimary,
    darkPrimaryDark: row.dark_primary_dark || DEFAULT_CENTER_SETTINGS.darkPrimaryDark,
    darkSidebar: row.dark_sidebar || DEFAULT_CENTER_SETTINGS.darkSidebar,
    darkSidebarSoft: row.dark_sidebar_soft || DEFAULT_CENTER_SETTINGS.darkSidebarSoft,
    darkSuccessBg: row.dark_success_bg || DEFAULT_CENTER_SETTINGS.darkSuccessBg,
    darkSuccessText: row.dark_success_text || DEFAULT_CENTER_SETTINGS.darkSuccessText,
    darkWarningBg: row.dark_warning_bg || DEFAULT_CENTER_SETTINGS.darkWarningBg,
    darkWarningText: row.dark_warning_text || DEFAULT_CENTER_SETTINGS.darkWarningText,
    darkErrorBg: row.dark_error_bg || DEFAULT_CENTER_SETTINGS.darkErrorBg,
    darkErrorText: row.dark_error_text || DEFAULT_CENTER_SETTINGS.darkErrorText,
    updatedAt,
    hasBrandLogo,
    hasFavicon,
    brandLogoUrl: hasBrandLogo ? `/centro/logo/v/${version}` : ASSET_FALLBACK_URL,
    faviconUrl: hasFavicon ? `/centro/favicon/v/${version}` : ASSET_FALLBACK_URL,
  };
}

function normalizeColor(value, fallback) {
  const normalizedValue = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return HEX_COLOR_PATTERN.test(normalizedValue) ? normalizedValue : fallback;
}

function getColorFormValue(value, fallback) {
  if (typeof value === 'string') {
    return value.trim().toUpperCase().slice(0, 7);
  }

  return fallback;
}

function buildFormValues(input = {}, fallback = null) {
  const base = fallback || DEFAULT_CENTER_SETTINGS;

  return {
    centerName: typeof input.centerName === 'string' ? input.centerName.trim() : base.centerName,
    sidebarSubtitle: typeof input.sidebarSubtitle === 'string' ? input.sidebarSubtitle.trim() : base.sidebarSubtitle,
    loginBrandLabel: typeof input.loginBrandLabel === 'string' ? input.loginBrandLabel.trim() : base.loginBrandLabel,
    removeBrandLogo: input.removeBrandLogo === '1' ? '1' : '0',
    removeFavicon: input.removeFavicon === '1' ? '1' : '0',
    lightBg: getColorFormValue(input.lightBg, base.lightBg),
    lightPanel: getColorFormValue(input.lightPanel, base.lightPanel),
    lightPanelSoft: getColorFormValue(input.lightPanelSoft, base.lightPanelSoft),
    lightText: getColorFormValue(input.lightText, base.lightText),
    lightMuted: getColorFormValue(input.lightMuted, base.lightMuted),
    lightLine: getColorFormValue(input.lightLine, base.lightLine),
    lightPrimary: getColorFormValue(input.lightPrimary, base.lightPrimary),
    lightPrimaryDark: getColorFormValue(input.lightPrimaryDark, base.lightPrimaryDark),
    lightSidebar: getColorFormValue(input.lightSidebar, base.lightSidebar),
    lightSidebarSoft: getColorFormValue(input.lightSidebarSoft, base.lightSidebarSoft),
    lightSuccessBg: getColorFormValue(input.lightSuccessBg, base.lightSuccessBg),
    lightSuccessText: getColorFormValue(input.lightSuccessText, base.lightSuccessText),
    lightWarningBg: getColorFormValue(input.lightWarningBg, base.lightWarningBg),
    lightWarningText: getColorFormValue(input.lightWarningText, base.lightWarningText),
    lightErrorBg: getColorFormValue(input.lightErrorBg, base.lightErrorBg),
    lightErrorText: getColorFormValue(input.lightErrorText, base.lightErrorText),
    darkBg: getColorFormValue(input.darkBg, base.darkBg),
    darkPanel: getColorFormValue(input.darkPanel, base.darkPanel),
    darkPanelSoft: getColorFormValue(input.darkPanelSoft, base.darkPanelSoft),
    darkText: getColorFormValue(input.darkText, base.darkText),
    darkMuted: getColorFormValue(input.darkMuted, base.darkMuted),
    darkLine: getColorFormValue(input.darkLine, base.darkLine),
    darkPrimary: getColorFormValue(input.darkPrimary, base.darkPrimary),
    darkPrimaryDark: getColorFormValue(input.darkPrimaryDark, base.darkPrimaryDark),
    darkSidebar: getColorFormValue(input.darkSidebar, base.darkSidebar),
    darkSidebarSoft: getColorFormValue(input.darkSidebarSoft, base.darkSidebarSoft),
    darkSuccessBg: getColorFormValue(input.darkSuccessBg, base.darkSuccessBg),
    darkSuccessText: getColorFormValue(input.darkSuccessText, base.darkSuccessText),
    darkWarningBg: getColorFormValue(input.darkWarningBg, base.darkWarningBg),
    darkWarningText: getColorFormValue(input.darkWarningText, base.darkWarningText),
    darkErrorBg: getColorFormValue(input.darkErrorBg, base.darkErrorBg),
    darkErrorText: getColorFormValue(input.darkErrorText, base.darkErrorText),
  };
}

function createValidationError(field, message) {
  const error = new Error(message);
  error.isValidationError = true;
  error.field = field;
  return error;
}

function validateTextField(field, value, label, minLength = 1, maxLength = 120) {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';

  if (normalizedValue.length < minLength) {
    throw createValidationError(field, `Debes indicar ${label}.`);
  }

  if (normalizedValue.length > maxLength) {
    throw createValidationError(field, `${label} no puede superar ${maxLength} caracteres.`);
  }

  return normalizedValue;
}

function validateColorField(field, value) {
  const normalizedValue = typeof value === 'string' ? value.trim().toUpperCase() : '';

  if (!HEX_COLOR_PATTERN.test(normalizedValue)) {
    throw createValidationError(field, 'El color debe usar formato #RRGGBB.');
  }

  return normalizedValue;
}

function validateBrandLogo(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || !file.buffer.length) {
    return { error: 'No se pudo procesar el logo seleccionado.' };
  }

  if (!BRAND_LOGO_MIME_TYPES.has(file.mimetype)) {
    return { error: 'El logo solo admite JPG, PNG o WEBP.' };
  }

  try {
    imageSize(file.buffer);
  } catch (error) {
    return { error: 'No se pudo leer el archivo del logo.' };
  }

  return {
    mimeType: file.mimetype,
    buffer: file.buffer,
  };
}

function validateFavicon(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || !file.buffer.length) {
    return { error: 'No se pudo procesar el favicon seleccionado.' };
  }

  if (!FAVICON_MIME_TYPES.has(file.mimetype)) {
    return { error: 'El favicon solo admite PNG o WEBP.' };
  }

  let dimensions;

  try {
    dimensions = imageSize(file.buffer);
  } catch (error) {
    return { error: 'No se pudo leer el archivo del favicon.' };
  }

  const width = Number(dimensions.width || 0);
  const height = Number(dimensions.height || 0);

  if (width !== height) {
    return { error: 'El favicon debe ser cuadrado.' };
  }

  if (width < 64 || height < 64) {
    return { error: 'El favicon debe tener un tamano minimo de 64x64 px.' };
  }

  return {
    mimeType: file.mimetype,
    buffer: file.buffer,
  };
}

function getBrandAssetFallbackUrl() {
  return ASSET_FALLBACK_URL;
}

function getThemeFieldName(prefix, suffix) {
  return `${prefix}${suffix}`;
}

function buildThemeCss(settings, prefix) {
  const name = prefix === 'light' ? ':root, [data-theme="nord"]' : '[data-theme="night"]';
  const suffix = prefix === 'light' ? 'light' : 'dark';

  return `${name} {
  --bg: ${settings[getThemeFieldName(suffix, 'Bg')]};
  --panel: ${settings[getThemeFieldName(suffix, 'Panel')]};
  --panel-soft: ${settings[getThemeFieldName(suffix, 'PanelSoft')]};
  --text: ${settings[getThemeFieldName(suffix, 'Text')]};
  --muted: ${settings[getThemeFieldName(suffix, 'Muted')]};
  --line: ${settings[getThemeFieldName(suffix, 'Line')]};
  --primary: ${settings[getThemeFieldName(suffix, 'Primary')]};
  --primary-dark: ${settings[getThemeFieldName(suffix, 'PrimaryDark')]};
  --sidebar: ${settings[getThemeFieldName(suffix, 'Sidebar')]};
  --sidebar-soft: ${settings[getThemeFieldName(suffix, 'SidebarSoft')]};
  --success-bg: ${settings[getThemeFieldName(suffix, 'SuccessBg')]};
  --success-text: ${settings[getThemeFieldName(suffix, 'SuccessText')]};
  --warning-bg: ${settings[getThemeFieldName(suffix, 'WarningBg')]};
  --warning-text: ${settings[getThemeFieldName(suffix, 'WarningText')]};
  --error-bg: ${settings[getThemeFieldName(suffix, 'ErrorBg')]};
  --error-text: ${settings[getThemeFieldName(suffix, 'ErrorText')]};
}`;
}

function buildCenterSettingsCss(settings) {
  return [
    buildThemeCss(settings, 'light'),
    buildThemeCss(settings, 'dark'),
    `[data-theme="night"] {
  --night-bg-0: ${settings.darkBg};
  --night-bg-1: ${settings.darkPanel};
  --night-bg-2: ${settings.darkPanelSoft};
  --night-bg-3: ${settings.darkSidebar};
  --night-bg-4: ${settings.darkSidebarSoft};
  --night-line: ${settings.darkLine};
  --night-line-strong: ${settings.darkSidebar};
  --night-text-1: ${settings.darkText};
  --night-text-2: ${settings.darkText};
  --night-text-3: ${settings.darkMuted};
  --night-primary: ${settings.darkPrimary};
  --night-primary-strong: ${settings.darkPrimaryDark};
}`,
`.dashboard-sidebar.sidebar {
  background: var(--sidebar);
  border-right-color: var(--line);
  color: var(--muted);
}

.dashboard-brand-copy strong,
.dashboard-sidebar-name,
.dashboard-topbar-title,
.dashboard-topbar-title h1,
.dashboard-topbar-user strong {
  color: var(--text);
}

.dashboard-brand-subtitle,
.dashboard-topbar-user span,
.dashboard-nav-section-title,
.dashboard-sidebar-role {
  color: var(--muted);
}

.dashboard-nav-link.nav-link {
  color: var(--muted);
}

.dashboard-nav-link.nav-link:hover {
  background: var(--panel-soft);
  color: var(--text);
}

.dashboard-nav-link.nav-link.is-active {
  background: rgba(226, 232, 240, 0.92);
  color: var(--primary);
}

.dashboard-topbar-inner,
.dashboard-topbar-divider,
.dashboard-sidebar-profile {
  border-color: var(--line);
}

.dashboard-icon-button,
.dashboard-logout-button.button.button-secondary,
.dashboard-circle-button {
  border-color: var(--line);
  background: var(--panel);
  color: var(--muted);
}

.dashboard-icon-button:hover,
.dashboard-logout-button.button.button-secondary:hover,
.dashboard-circle-button:hover {
  border-color: var(--primary);
  background: var(--panel-soft);
  color: var(--primary);
}

.dashboard-sidebar-avatar-edit {
  background: var(--primary);
}

.dashboard-sidebar-avatar-button:hover .dashboard-sidebar-avatar-edit,
.dashboard-sidebar-avatar-button:focus-visible .dashboard-sidebar-avatar-edit {
  background: var(--primary-dark);
}

body.auth-body {
  --login-accent: var(--primary);
  --login-accent-strong: var(--primary-dark);
  background:
    radial-gradient(circle at 8% 8%, color-mix(in srgb, var(--primary) 18%, transparent), transparent 30%),
    radial-gradient(circle at 92% 12%, color-mix(in srgb, var(--sidebar-soft) 18%, transparent), transparent 34%),
    linear-gradient(180deg, var(--bg) 0%, var(--panel-soft) 44%, var(--bg) 100%);
  color: var(--text);
}

.campus-login-card {
  border-color: var(--line);
  background: var(--panel);
  box-shadow: var(--shadow);
}

.campus-login-hero {
  color: ${settings.lightPanel};
  background: linear-gradient(145deg, var(--primary) 0%, var(--primary-dark) 100%);
}

[data-theme="night"] .campus-login-hero {
  color: ${settings.darkText};
  background: linear-gradient(145deg, var(--primary-dark) 0%, var(--primary) 100%);
}

.campus-login-panel {
  background: var(--panel-soft);
}

.campus-login-head h2,
.campus-login-label-row label,
.campus-login-demo-box strong {
  color: var(--text);
}

.campus-login-head p,
.campus-login-forgot-link,
.campus-login-demo-box p {
  color: var(--muted);
}

.campus-login-forgot-link:hover,
.campus-login-forgot-link:focus-visible {
  color: var(--primary);
}

.campus-login-input-wrap {
  border-color: var(--line);
  background: var(--panel);
}

.campus-login-input-wrap:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 26%, transparent);
}

.campus-login-input-wrap .material-symbols-outlined,
.campus-login-password-toggle {
  color: var(--muted);
}

.campus-login-password-toggle:hover,
.campus-login-password-toggle:focus-visible {
  color: var(--text);
  background: color-mix(in srgb, var(--primary) 14%, transparent);
}

.campus-login-submit-button {
  border-color: var(--login-accent);
  background: var(--login-accent);
}

.campus-login-submit-button:hover,
.campus-login-submit-button:focus-visible {
  border-color: var(--login-accent-strong);
  background: var(--login-accent-strong);
}

.campus-login-demo-box {
  background: var(--panel);
  border-color: var(--line);
}
`,
  ].join('\n\n');
}

// getCenterSettings corre en cada peticion (localsMiddleware). Cacheamos en memoria
// para no golpear Postgres ni reconstruir el CSS cada vez. TTL corto para que, en
// serverless, las instancias que no procesaron el update se auto-refresquen.
let cachedCenterSettings = null;
let cachedCenterSettingsAt = 0;
const CENTER_SETTINGS_CACHE_TTL_MS = Math.max(Number(process.env.CENTER_SETTINGS_CACHE_TTL_MS) || 60000, 0);

function clearCenterSettingsCache() {
  cachedCenterSettings = null;
  cachedCenterSettingsAt = 0;
}

async function getCenterSettings() {
  const isFresh =
    cachedCenterSettings &&
    CENTER_SETTINGS_CACHE_TTL_MS > 0 &&
    Date.now() - cachedCenterSettingsAt < CENTER_SETTINGS_CACHE_TTL_MS;

  if (isFresh) {
    return cachedCenterSettings;
  }

  const row = await centerSettingsModel.findCenterSettings();
  const settings = mapRowToCenterSettings(row);
  cachedCenterSettings = {
    ...settings,
    cssText: buildCenterSettingsCss(settings),
  };
  cachedCenterSettingsAt = Date.now();
  return cachedCenterSettings;
}

function getCenterSettingsThemeGroups() {
  return THEME_GROUPS.map((group) => ({ ...group }));
}

function validateCenterSettingsInput(input, files = {}, currentSettings = DEFAULT_CENTER_SETTINGS) {
  const normalizedInput = buildFormValues(input, currentSettings);
  const nextSettings = {
    centerName: validateTextField('centerName', normalizedInput.centerName, 'el nombre del centro'),
    sidebarSubtitle: validateTextField('sidebarSubtitle', normalizedInput.sidebarSubtitle, 'el subtitulo del sidebar', 1, 80),
    loginBrandLabel: validateTextField('loginBrandLabel', normalizedInput.loginBrandLabel, 'la etiqueta de marca del login', 1, 80),
    removeBrandLogo: normalizedInput.removeBrandLogo === '1',
    removeFavicon: normalizedInput.removeFavicon === '1',
  };

  for (const field of CENTER_SETTINGS_COLOR_FIELDS) {
    nextSettings[field] = validateColorField(field, normalizedInput[field]);
  }

  const brandLogoFile = Array.isArray(files.brandLogo) ? files.brandLogo[0] : null;
  const faviconFile = Array.isArray(files.favicon) ? files.favicon[0] : null;

  if (brandLogoFile) {
    const validatedLogo = validateBrandLogo(brandLogoFile);

    if (validatedLogo.error) {
      throw createValidationError('brandLogo', validatedLogo.error);
    }

    nextSettings.brandLogoMimeType = validatedLogo.mimeType;
    nextSettings.brandLogoData = validatedLogo.buffer;
  } else if (nextSettings.removeBrandLogo) {
    nextSettings.brandLogoMimeType = null;
    nextSettings.brandLogoData = null;
  } else {
    nextSettings.brandLogoMimeType = currentSettings.brandLogoMimeType || null;
    nextSettings.brandLogoData = currentSettings.brandLogoData || null;
  }

  if (faviconFile) {
    const validatedFavicon = validateFavicon(faviconFile);

    if (validatedFavicon.error) {
      throw createValidationError('favicon', validatedFavicon.error);
    }

    nextSettings.faviconMimeType = validatedFavicon.mimeType;
    nextSettings.faviconData = validatedFavicon.buffer;
  } else if (nextSettings.removeFavicon) {
    nextSettings.faviconMimeType = null;
    nextSettings.faviconData = null;
  } else {
    nextSettings.faviconMimeType = currentSettings.faviconMimeType || null;
    nextSettings.faviconData = currentSettings.faviconData || null;
  }

  return nextSettings;
}

async function updateCenterSettings(input, files = {}) {
  const currentSettings = await getCenterSettings();
  // getCenterSettings ya no trae los BYTEA; los recuperamos aparte para poder
  // preservar el logo/favicon existente cuando el admin edita otros campos.
  const [brandLogoBlob, faviconBlob] = await Promise.all([
    centerSettingsModel.findBrandLogoBlob(),
    centerSettingsModel.findFaviconBlob(),
  ]);
  const currentSettingsWithAssets = {
    ...currentSettings,
    brandLogoMimeType: (brandLogoBlob && brandLogoBlob.brand_logo_mime_type) || null,
    brandLogoData: (brandLogoBlob && brandLogoBlob.brand_logo_data) || null,
    faviconMimeType: (faviconBlob && faviconBlob.favicon_mime_type) || null,
    faviconData: (faviconBlob && faviconBlob.favicon_data) || null,
  };
  const payload = validateCenterSettingsInput(input, files, currentSettingsWithAssets);
  const updatedRow = await centerSettingsModel.upsertCenterSettings(payload);
  clearCenterSettingsCache();
  return mapRowToCenterSettings(updatedRow);
}

async function getBrandLogoResponse() {
  const row = await centerSettingsModel.findBrandLogoBlob();

  if (!row || !row.brand_logo_mime_type || !row.brand_logo_data) {
    return null;
  }

  return {
    mimeType: row.brand_logo_mime_type,
    buffer: row.brand_logo_data,
    updatedAt: row.updated_at || null,
  };
}

async function getFaviconResponse() {
  const row = await centerSettingsModel.findFaviconBlob();

  if (!row || !row.favicon_mime_type || !row.favicon_data) {
    return null;
  }

  return {
    mimeType: row.favicon_mime_type,
    buffer: row.favicon_data,
    updatedAt: row.updated_at || null,
  };
}

module.exports = {
  DEFAULT_CENTER_SETTINGS,
  CENTER_SETTINGS_COLOR_FIELDS,
  HEX_COLOR_PATTERN,
  getBrandAssetFallbackUrl,
  getCenterSettings,
  clearCenterSettingsCache,
  getCenterSettingsThemeGroups,
  buildCenterSettingsCss,
  buildFormValues,
  updateCenterSettings,
  validateCenterSettingsInput,
  getBrandLogoResponse,
  getFaviconResponse,
};
