const test = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');

require('../../src/config/env');

const centerSettingsService = require('../../src/services/center-settings.service');
const {
  SessionClient,
  startTestServer,
  shutdownTestEnvironment,
  loginAs,
  createTempIdentity,
  createTempUser,
  deleteUser,
  wait,
} = require('../helpers/integration-helpers');

let server;
let baseUrl;
let pool;
let tempAdmin;
let tempTeacher;
let tempSecretary;
let originalSettingsRow = null;

const DEFAULTS = centerSettingsService.DEFAULT_CENTER_SETTINGS;
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let index = 0; index < 256; index += 1) {
    let value = index;

    for (let shift = 0; shift < 8; shift += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }

    table[index] = value >>> 0;
  }

  return table;
})();

function calculateCrc32(buffer) {
  let crc = 0xffffffff;

  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function buildPngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const chunkType = Buffer.from(type, 'ascii');
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(calculateCrc32(Buffer.concat([chunkType, data])), 0);

  return Buffer.concat([length, chunkType, data, crcBuffer]);
}

function createPngBuffer(width, height, color = [35, 86, 216, 255]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowSize = width * 4 + 1;
  const raw = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0;

    for (let x = 0; x < width; x += 1) {
      const pixelOffset = rowOffset + 1 + x * 4;
      raw[pixelOffset] = color[0];
      raw[pixelOffset + 1] = color[1];
      raw[pixelOffset + 2] = color[2];
      raw[pixelOffset + 3] = color[3];
    }
  }

  return Buffer.concat([
    PNG_SIGNATURE,
    buildPngChunk('IHDR', ihdr),
    buildPngChunk('IDAT', zlib.deflateSync(raw)),
    buildPngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function readCenterSettingsRow() {
  const result = await pool.query('SELECT * FROM center_settings WHERE id = 1 LIMIT 1');
  return result.rows[0] || null;
}

async function restoreCenterSettingsRow(row) {
  if (!row) {
    await pool.query('DELETE FROM center_settings WHERE id = 1');
    return;
  }

  const columns = Object.keys(row);
  const values = columns.map((columnName) => row[columnName]);
  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
  const updateAssignments = columns
    .filter((columnName) => columnName !== 'id')
    .map((columnName) => `${columnName} = EXCLUDED.${columnName}`)
    .join(', ');

  await pool.query(
    `
    INSERT INTO center_settings (${columns.join(', ')})
    VALUES (${placeholders})
    ON CONFLICT (id) DO UPDATE
    SET ${updateAssignments}
  `,
    values
  );
}

function buildMultipartFormData(overrides = {}, files = {}) {
  const data = new FormData();
  const payload = {
    centerName: DEFAULTS.centerName,
    sidebarSubtitle: DEFAULTS.sidebarSubtitle,
    loginBrandLabel: DEFAULTS.loginBrandLabel,
    removeBrandLogo: '0',
    removeFavicon: '0',
    lightBg: DEFAULTS.lightBg,
    lightPanel: DEFAULTS.lightPanel,
    lightPanelSoft: DEFAULTS.lightPanelSoft,
    lightText: DEFAULTS.lightText,
    lightMuted: DEFAULTS.lightMuted,
    lightLine: DEFAULTS.lightLine,
    lightPrimary: DEFAULTS.lightPrimary,
    lightPrimaryDark: DEFAULTS.lightPrimaryDark,
    lightSidebar: DEFAULTS.lightSidebar,
    lightSidebarSoft: DEFAULTS.lightSidebarSoft,
    lightSuccessBg: DEFAULTS.lightSuccessBg,
    lightSuccessText: DEFAULTS.lightSuccessText,
    lightWarningBg: DEFAULTS.lightWarningBg,
    lightWarningText: DEFAULTS.lightWarningText,
    lightErrorBg: DEFAULTS.lightErrorBg,
    lightErrorText: DEFAULTS.lightErrorText,
    darkBg: DEFAULTS.darkBg,
    darkPanel: DEFAULTS.darkPanel,
    darkPanelSoft: DEFAULTS.darkPanelSoft,
    darkText: DEFAULTS.darkText,
    darkMuted: DEFAULTS.darkMuted,
    darkLine: DEFAULTS.darkLine,
    darkPrimary: DEFAULTS.darkPrimary,
    darkPrimaryDark: DEFAULTS.darkPrimaryDark,
    darkSidebar: DEFAULTS.darkSidebar,
    darkSidebarSoft: DEFAULTS.darkSidebarSoft,
    darkSuccessBg: DEFAULTS.darkSuccessBg,
    darkSuccessText: DEFAULTS.darkSuccessText,
    darkWarningBg: DEFAULTS.darkWarningBg,
    darkWarningText: DEFAULTS.darkWarningText,
    darkErrorBg: DEFAULTS.darkErrorBg,
    darkErrorText: DEFAULTS.darkErrorText,
    ...overrides,
  };

  Object.entries(payload).forEach(([key, value]) => {
    data.append(key, String(value));
  });

  if (files.brandLogo) {
    data.append('brandLogo', new Blob([files.brandLogo], { type: 'image/png' }), 'brand-logo.png');
  }

  if (files.favicon) {
    data.append('favicon', new Blob([files.favicon], { type: 'image/png' }), 'favicon.png');
  }

  return data;
}

function extractVersionedUrl(body, kind) {
  const match = body.match(new RegExp(`/${kind}/v/\\d+`));
  return match ? match[0] : null;
}

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const guest = new SessionClient(baseUrl);
  const loginResponse = await guest.request('/login');
  assert.equal(loginResponse.status, 200);

  originalSettingsRow = await readCenterSettingsRow();

  const adminUsername = createTempIdentity('admin-centro');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Centro Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const teacherUsername = createTempIdentity('profesor-centro');
  tempTeacher = await createTempUser(pool, {
    fullName: 'Profesor Centro Tests',
    username: teacherUsername,
    email: `${teacherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const secretaryUsername = createTempIdentity('secretaria-centro');
  tempSecretary = await createTempUser(pool, {
    fullName: 'Secretaria Centro Tests',
    username: secretaryUsername,
    email: `${secretaryUsername}@centro.local`,
    password: 'Secretaria1234!',
    role: 'secretaria',
  });
});

test.after(async () => {
  await restoreCenterSettingsRow(originalSettingsRow);

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  if (tempTeacher) {
    await deleteUser(pool, tempTeacher.id);
  }

  if (tempSecretary) {
    await deleteUser(pool, tempSecretary.id);
  }

  await shutdownTestEnvironment(server);
});

test('solo admin accede y guarda en /admin/centro', async () => {
  const admin = new SessionClient(baseUrl);
  const teacher = new SessionClient(baseUrl);
  const secretary = new SessionClient(baseUrl);

  let response = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/dashboard');
  await wait(100);

  response = await admin.request('/admin/centro');
  assert.equal(response.status, 200);

  response = await loginAs(teacher, tempTeacher.username, 'Profesor1234!');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/dashboard');
  await wait(100);

  response = await teacher.request('/admin/centro');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/dashboard');

  response = await loginAs(secretary, tempSecretary.username, 'Secretaria1234!');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/dashboard');
  await wait(100);

  response = await secretary.request('/admin/centro');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/dashboard');
});

test('guarda branding global, cambia title y sirve logo/favicon versionados', async () => {
  const admin = new SessionClient(baseUrl);
  const guest = new SessionClient(baseUrl);

  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const desiredCenterName = 'Centro de Pruebas TFG';
  const desiredSidebarSubtitle = 'Administracion Visual';
  const desiredLoginBrandLabel = 'Acceso Centro TFG';
  const desiredLightPrimary = '#0E7490';
  const desiredDarkPrimary = '#7DD3FC';

  const saveResponse = await admin.request('/admin/centro', {
    method: 'POST',
    body: buildMultipartFormData(
      {
        centerName: desiredCenterName,
        sidebarSubtitle: desiredSidebarSubtitle,
        loginBrandLabel: desiredLoginBrandLabel,
        lightPrimary: desiredLightPrimary,
        lightPrimaryDark: '#155E75',
        darkPrimary: desiredDarkPrimary,
        darkPrimaryDark: '#38BDF8',
      },
      {
        brandLogo: createPngBuffer(180, 60, [14, 116, 144, 255]),
        favicon: createPngBuffer(64, 64, [125, 211, 252, 255]),
      }
    ),
  });

  assert.equal(saveResponse.status, 302);
  assert.equal(saveResponse.headers.get('location'), '/admin/centro');

  const dashboardResponse = await admin.request('/dashboard');
  assert.equal(dashboardResponse.status, 200);
  const dashboardBody = await dashboardResponse.text();
  assert.match(dashboardBody, new RegExp(desiredCenterName));
  assert.match(dashboardBody, new RegExp(desiredSidebarSubtitle));

  const guestLoginResponse = await guest.request('/login');
  assert.equal(guestLoginResponse.status, 200);
  const guestLoginBody = await guestLoginResponse.text();
  assert.match(guestLoginBody, new RegExp(`<title>${desiredCenterName}</title>`));
  assert.match(guestLoginBody, new RegExp(desiredLoginBrandLabel));
  assert.match(guestLoginBody, new RegExp(`--primary: ${desiredLightPrimary};`));
  assert.match(guestLoginBody, new RegExp(`--primary: ${desiredDarkPrimary};`));

  const logoUrl = extractVersionedUrl(guestLoginBody, 'centro/logo');
  const faviconUrl = extractVersionedUrl(guestLoginBody, 'centro/favicon');
  assert.ok(logoUrl);
  assert.ok(faviconUrl);

  const logoResponse = await guest.request(logoUrl);
  assert.equal(logoResponse.status, 200);
  assert.equal(logoResponse.headers.get('content-type'), 'image/png');

  const faviconResponse = await guest.request(faviconUrl);
  assert.equal(faviconResponse.status, 200);
  assert.equal(faviconResponse.headers.get('content-type'), 'image/png');
});

test('rechaza favicon invalido sin machacar la configuracion previa', async () => {
  const admin = new SessionClient(baseUrl);
  const guest = new SessionClient(baseUrl);

  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const preservedTitle = 'Centro Persistente Valido';
  const firstSaveResponse = await admin.request('/admin/centro', {
    method: 'POST',
    body: buildMultipartFormData({
      centerName: preservedTitle,
      sidebarSubtitle: 'Sidebar Valido',
      loginBrandLabel: 'Login Valido',
    }),
  });

  assert.equal(firstSaveResponse.status, 302);
  assert.equal(firstSaveResponse.headers.get('location'), '/admin/centro');

  const invalidSaveResponse = await admin.request('/admin/centro', {
    method: 'POST',
    body: buildMultipartFormData(
      {
        centerName: 'No Debe Persistir',
        sidebarSubtitle: 'No Debe Persistir',
        loginBrandLabel: 'No Debe Persistir',
      },
      {
        favicon: createPngBuffer(32, 32, [220, 38, 38, 255]),
      }
    ),
  });

  assert.equal(invalidSaveResponse.status, 422);
  const invalidBody = await invalidSaveResponse.text();
  assert.match(invalidBody, /64x64/);

  const guestLoginResponse = await guest.request('/login');
  assert.equal(guestLoginResponse.status, 200);
  const guestLoginBody = await guestLoginResponse.text();
  assert.match(guestLoginBody, new RegExp(`<title>${preservedTitle}</title>`));
  assert.doesNotMatch(guestLoginBody, /No Debe Persistir/);
});
