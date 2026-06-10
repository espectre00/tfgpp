const { getDb } = require('../database/connection');

let ensureTablePromise;

// Todas las columnas excepto los BYTEA (brand_logo_data, favicon_data). Esta es la
// consulta que corre en cada peticion via localsMiddleware: traer los binarios aqui
// disparaba cientos de KB desde Postgres en cada pagina. Los blobs se piden aparte
// solo en las rutas /centro/logo y /centro/favicon.
const CENTER_SETTINGS_LITE_COLUMNS = `
  id,
  center_name,
  sidebar_subtitle,
  login_brand_label,
  brand_logo_mime_type,
  favicon_mime_type,
  light_bg, light_panel, light_panel_soft, light_text, light_muted, light_line,
  light_primary, light_primary_dark, light_sidebar, light_sidebar_soft,
  light_success_bg, light_success_text, light_warning_bg, light_warning_text,
  light_error_bg, light_error_text,
  dark_bg, dark_panel, dark_panel_soft, dark_text, dark_muted, dark_line,
  dark_primary, dark_primary_dark, dark_sidebar, dark_sidebar_soft,
  dark_success_bg, dark_success_text, dark_warning_bg, dark_warning_text,
  dark_error_bg, dark_error_text,
  updated_at
`;

function isMissingRelationError(error) {
  return Boolean(error && error.code === '42P01');
}

async function ensureCenterSettingsTable() {
  if (!ensureTablePromise) {
    ensureTablePromise = (async () => {
      const db = await getDb();
      await db.exec(`
        CREATE TABLE IF NOT EXISTS center_settings (
          id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
          center_name TEXT NOT NULL,
          sidebar_subtitle TEXT NOT NULL,
          login_brand_label TEXT NOT NULL,
          brand_logo_mime_type TEXT,
          brand_logo_data BYTEA,
          favicon_mime_type TEXT,
          favicon_data BYTEA,
          light_bg CHAR(7) NOT NULL,
          light_panel CHAR(7) NOT NULL,
          light_panel_soft CHAR(7) NOT NULL,
          light_text CHAR(7) NOT NULL,
          light_muted CHAR(7) NOT NULL,
          light_line CHAR(7) NOT NULL,
          light_primary CHAR(7) NOT NULL,
          light_primary_dark CHAR(7) NOT NULL,
          light_sidebar CHAR(7) NOT NULL,
          light_sidebar_soft CHAR(7) NOT NULL,
          light_success_bg CHAR(7) NOT NULL,
          light_success_text CHAR(7) NOT NULL,
          light_warning_bg CHAR(7) NOT NULL,
          light_warning_text CHAR(7) NOT NULL,
          light_error_bg CHAR(7) NOT NULL,
          light_error_text CHAR(7) NOT NULL,
          dark_bg CHAR(7) NOT NULL,
          dark_panel CHAR(7) NOT NULL,
          dark_panel_soft CHAR(7) NOT NULL,
          dark_text CHAR(7) NOT NULL,
          dark_muted CHAR(7) NOT NULL,
          dark_line CHAR(7) NOT NULL,
          dark_primary CHAR(7) NOT NULL,
          dark_primary_dark CHAR(7) NOT NULL,
          dark_sidebar CHAR(7) NOT NULL,
          dark_sidebar_soft CHAR(7) NOT NULL,
          dark_success_bg CHAR(7) NOT NULL,
          dark_success_text CHAR(7) NOT NULL,
          dark_warning_bg CHAR(7) NOT NULL,
          dark_warning_text CHAR(7) NOT NULL,
          dark_error_bg CHAR(7) NOT NULL,
          dark_error_text CHAR(7) NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
    })().catch((error) => {
      ensureTablePromise = null;
      throw error;
    });
  }

  return ensureTablePromise;
}

async function findCenterSettings() {
  const db = await getDb();
  const sql = `
    SELECT ${CENTER_SETTINGS_LITE_COLUMNS}
    FROM center_settings
    WHERE id = 1
    LIMIT 1
  `;

  try {
    return await db.get(sql);
  } catch (error) {
    if (!isMissingRelationError(error)) {
      throw error;
    }

    await ensureCenterSettingsTable();
    return db.get(sql);
  }
}

async function findBrandLogoBlob() {
  const db = await getDb();

  try {
    return await db.get(
      `
      SELECT brand_logo_mime_type, brand_logo_data, updated_at
      FROM center_settings
      WHERE id = 1
      LIMIT 1
    `
    );
  } catch (error) {
    if (!isMissingRelationError(error)) {
      throw error;
    }

    return null;
  }
}

async function findFaviconBlob() {
  const db = await getDb();

  try {
    return await db.get(
      `
      SELECT favicon_mime_type, favicon_data, updated_at
      FROM center_settings
      WHERE id = 1
      LIMIT 1
    `
    );
  } catch (error) {
    if (!isMissingRelationError(error)) {
      throw error;
    }

    return null;
  }
}

async function upsertCenterSettings(data) {
  const db = await getDb();
  await ensureCenterSettingsTable();

  await db.run(
    `
    INSERT INTO center_settings (
      id,
      center_name,
      sidebar_subtitle,
      login_brand_label,
      brand_logo_mime_type,
      brand_logo_data,
      favicon_mime_type,
      favicon_data,
      light_bg,
      light_panel,
      light_panel_soft,
      light_text,
      light_muted,
      light_line,
      light_primary,
      light_primary_dark,
      light_sidebar,
      light_sidebar_soft,
      light_success_bg,
      light_success_text,
      light_warning_bg,
      light_warning_text,
      light_error_bg,
      light_error_text,
      dark_bg,
      dark_panel,
      dark_panel_soft,
      dark_text,
      dark_muted,
      dark_line,
      dark_primary,
      dark_primary_dark,
      dark_sidebar,
      dark_sidebar_soft,
      dark_success_bg,
      dark_success_text,
      dark_warning_bg,
      dark_warning_text,
      dark_error_bg,
      dark_error_text,
      updated_at
    )
    VALUES (
      1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, now()
    )
    ON CONFLICT (id) DO UPDATE
    SET center_name = EXCLUDED.center_name,
        sidebar_subtitle = EXCLUDED.sidebar_subtitle,
        login_brand_label = EXCLUDED.login_brand_label,
        brand_logo_mime_type = EXCLUDED.brand_logo_mime_type,
        brand_logo_data = EXCLUDED.brand_logo_data,
        favicon_mime_type = EXCLUDED.favicon_mime_type,
        favicon_data = EXCLUDED.favicon_data,
        light_bg = EXCLUDED.light_bg,
        light_panel = EXCLUDED.light_panel,
        light_panel_soft = EXCLUDED.light_panel_soft,
        light_text = EXCLUDED.light_text,
        light_muted = EXCLUDED.light_muted,
        light_line = EXCLUDED.light_line,
        light_primary = EXCLUDED.light_primary,
        light_primary_dark = EXCLUDED.light_primary_dark,
        light_sidebar = EXCLUDED.light_sidebar,
        light_sidebar_soft = EXCLUDED.light_sidebar_soft,
        light_success_bg = EXCLUDED.light_success_bg,
        light_success_text = EXCLUDED.light_success_text,
        light_warning_bg = EXCLUDED.light_warning_bg,
        light_warning_text = EXCLUDED.light_warning_text,
        light_error_bg = EXCLUDED.light_error_bg,
        light_error_text = EXCLUDED.light_error_text,
        dark_bg = EXCLUDED.dark_bg,
        dark_panel = EXCLUDED.dark_panel,
        dark_panel_soft = EXCLUDED.dark_panel_soft,
        dark_text = EXCLUDED.dark_text,
        dark_muted = EXCLUDED.dark_muted,
        dark_line = EXCLUDED.dark_line,
        dark_primary = EXCLUDED.dark_primary,
        dark_primary_dark = EXCLUDED.dark_primary_dark,
        dark_sidebar = EXCLUDED.dark_sidebar,
        dark_sidebar_soft = EXCLUDED.dark_sidebar_soft,
        dark_success_bg = EXCLUDED.dark_success_bg,
        dark_success_text = EXCLUDED.dark_success_text,
        dark_warning_bg = EXCLUDED.dark_warning_bg,
        dark_warning_text = EXCLUDED.dark_warning_text,
        dark_error_bg = EXCLUDED.dark_error_bg,
        dark_error_text = EXCLUDED.dark_error_text,
        updated_at = now()
  `,
    [
      data.centerName,
      data.sidebarSubtitle,
      data.loginBrandLabel,
      data.brandLogoMimeType,
      data.brandLogoData,
      data.faviconMimeType,
      data.faviconData,
      data.lightBg,
      data.lightPanel,
      data.lightPanelSoft,
      data.lightText,
      data.lightMuted,
      data.lightLine,
      data.lightPrimary,
      data.lightPrimaryDark,
      data.lightSidebar,
      data.lightSidebarSoft,
      data.lightSuccessBg,
      data.lightSuccessText,
      data.lightWarningBg,
      data.lightWarningText,
      data.lightErrorBg,
      data.lightErrorText,
      data.darkBg,
      data.darkPanel,
      data.darkPanelSoft,
      data.darkText,
      data.darkMuted,
      data.darkLine,
      data.darkPrimary,
      data.darkPrimaryDark,
      data.darkSidebar,
      data.darkSidebarSoft,
      data.darkSuccessBg,
      data.darkSuccessText,
      data.darkWarningBg,
      data.darkWarningText,
      data.darkErrorBg,
      data.darkErrorText,
    ]
  );

  return findCenterSettings();
}

module.exports = {
  findCenterSettings,
  findBrandLogoBlob,
  findFaviconBlob,
  upsertCenterSettings,
};
