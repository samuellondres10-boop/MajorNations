import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRegistrationsCsv,
  escapeCsvCell,
  filterAdminRegistrations,
  formatSubmissionDate,
  formatTeamClipboardText,
  isAuthorizedOrganizerAccount,
  type AdminFormatOptions,
  type AdminFullRegistration,
} from './adminExport';

test('isAuthorizedOrganizerAccount strictly allows only verified samuellondres10@gmail.com', () => {
  assert.equal(isAuthorizedOrganizerAccount('samuellondres10@gmail.com', true), true);
  assert.equal(isAuthorizedOrganizerAccount('SAMUELLONDRES10@GMAIL.COM', true), true);
  assert.equal(isAuthorizedOrganizerAccount('samuellondres10@gmail.com', false), false);
  assert.equal(isAuthorizedOrganizerAccount('other@gmail.com', true), false);
  assert.equal(isAuthorizedOrganizerAccount(null, true), false);
  assert.equal(isAuthorizedOrganizerAccount(undefined, undefined), false);
});

const sampleOptions: AdminFormatOptions = {
  locale: 'pt',
  getCountryName: (code) => (code === 'BR' ? 'Brasil' : code === 'FR' ? 'França' : code),
  getRegionName: (region) => region,
  getStatusLabel: (status) =>
    status === 'confirmada' ? 'Confirmada' : status === 'cancelada' ? 'Cancelada' : 'Em Análise',
  getRoleLabel: (role) =>
    role === 'capitao' ? 'Capitão' : role === 'reserva' ? 'Reserva' : 'Piloto',
  labels: {
    country: 'País',
    countryCode: 'Código',
    tag: 'Tag',
    region: 'Região',
    status: 'Status',
    submittedAt: 'Data de envio',
    captainEmail: 'E-mail do Capitão',
    notes: 'Observações',
    noNotes: 'Sem observações',
    notAvailable: 'Recente',
    driversHeading: 'ESCALAÇÃO (6 PILOTOS):',
    driverColPrefix: 'Piloto',
    gamertag: 'Gamertag',
    realName: 'Nome Real',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
  },
};

const sampleEntry: AdminFullRegistration = {
  team: {
    countryCode: 'BR',
    countryName: 'Brasil',
    region: 'América do Sul',
    teamTag: 'BRA',
    captainGamertag: 'Vikzin',
    driverGamertags: ['Vikzin', 'Lanzin', 'DanielDK', 'Gabriel Koba', 'Lima', 'Kauanzin'],
    driverCount: 6,
    status: 'confirmada',
    isPublic: false,
    ownerId: 'uid_br',
    createdAtMs: Date.UTC(2026, 11, 9, 14, 30, 0),
    updatedAtMs: Date.UTC(2026, 11, 9, 14, 30, 0),
  },
  roster: {
    countryCode: 'BR',
    ownerId: 'uid_br',
    captainEmail: 'vikzin@example.com',
    notes: 'Estrategista Liveira, livery "Verde & Ouro"',
    drivers: [
      { gamertag: 'Vikzin', realName: 'Vitor Silva', whatsapp: '+55 11 98888-0001', instagram: '@vikzin', role: 'capitao' },
      { gamertag: 'Lanzin', realName: 'Lucas Andrade', whatsapp: '+55 11 98888-0002', instagram: '@lanzin', role: 'titular' },
      { gamertag: 'DanielDK', realName: 'Daniel Costa', whatsapp: '+55 21 98888-0003', instagram: '@danieldk', role: 'titular' },
      { gamertag: 'Gabriel Koba', realName: 'Gabriel Koba', whatsapp: '+55 31 98888-0004', instagram: '@koba', role: 'titular' },
      { gamertag: 'Lima', realName: 'Mateus Lima', whatsapp: '+55 41 98888-0005', instagram: '@lima_frl', role: 'titular' },
      { gamertag: 'Kauanzin', realName: 'Kauan Rocha', whatsapp: '+55 51 98888-0006', instagram: '@kauanzin', role: 'titular' },
    ],
  },
};

test('escapeCsvCell escapes quotes and neutralizes spreadsheet formula triggers', () => {
  assert.equal(escapeCsvCell('Brasil'), '"Brasil"');
  assert.equal(escapeCsvCell('Livery "Ouro"'), '"Livery ""Ouro"""');
  assert.equal(escapeCsvCell('+55 11 98888-0001'), '"\'+55 11 98888-0001"');
  assert.equal(escapeCsvCell('@vikzin'), '"\'@vikzin"');
  assert.equal(escapeCsvCell('=CMD()'), '"\'=CMD()"');
});

test('buildRegistrationsCsv outputs UTF-8 BOM, 32 columns, and all 6 drivers complete data', () => {
  const csv = buildRegistrationsCsv([sampleEntry], sampleOptions);
  assert.ok(csv.startsWith('\uFEFF'), 'CSV should begin with UTF-8 BOM for Excel compatibility');

  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines.length, 2);

  // Header has 8 base columns + 6 * 4 driver columns = 32 columns
  const headerCols = lines[0].split(',');
  assert.equal(headerCols.length, 32);

  // Row includes country, tag, escaped notes, and all 6 drivers
  assert.ok(lines[1].includes('"Brasil"'));
  assert.ok(lines[1].includes('"BRA"'));
  assert.ok(lines[1].includes('"Estrategista Liveira, livery ""Verde & Ouro"""'));
  assert.ok(lines[1].includes('"Vikzin"'));
  assert.ok(lines[1].includes('"Vitor Silva"'));
  assert.ok(lines[1].includes('"\'+55 11 98888-0001"'));
  assert.ok(lines[1].includes('"\'@vikzin"'));
  assert.ok(lines[1].includes('"Kauanzin"'));
  assert.ok(lines[1].includes('"\'@kauanzin"'));
});

test('formatTeamClipboardText outputs readable structured dossier for all 6 drivers and notes', () => {
  const text = formatTeamClipboardText(sampleEntry, sampleOptions);
  assert.ok(text.includes('País: Brasil (BR)'));
  assert.ok(text.includes('Tag: BRA'));
  assert.ok(text.includes('01. [Capitão] Vikzin — Vitor Silva | WhatsApp: +55 11 98888-0001 | Instagram: @vikzin'));
  assert.ok(text.includes('06. [Piloto] Kauanzin — Kauan Rocha | WhatsApp: +55 51 98888-0006 | Instagram: @kauanzin'));
  assert.ok(text.includes('Observações: Estrategista Liveira, livery "Verde & Ouro"'));
});

test('filterAdminRegistrations filters by region, status, and deep driver PII search', () => {
  const frEntry: AdminFullRegistration = {
    team: {
      ...sampleEntry.team,
      countryCode: 'FR',
      countryName: 'França',
      region: 'Europa',
      teamTag: 'FRA',
      status: 'em_analise',
      captainGamertag: 'SartheKing',
      driverGamertags: ['SartheKing', 'P2', 'P3', 'P4', 'P5', 'P6'],
    },
    roster: null,
  };

  const all = [sampleEntry, frEntry];
  assert.equal(filterAdminRegistrations(all, 'Europa', 'todos', '').length, 1);
  assert.equal(filterAdminRegistrations(all, 'Todas', 'confirmada', '').length, 1);
  // Deep search matches real name, WhatsApp, Instagram, and notes
  assert.equal(filterAdminRegistrations(all, 'Todas', 'todos', 'Kauan Rocha').length, 1);
  assert.equal(filterAdminRegistrations(all, 'Todas', 'todos', '98888-0004').length, 1);
  assert.equal(filterAdminRegistrations(all, 'Todas', 'todos', '@lima_frl').length, 1);
  assert.equal(filterAdminRegistrations(all, 'Todas', 'todos', 'Liveira').length, 1);
});

test('formatSubmissionDate handles valid timestamps and graceful fallback', () => {
  assert.equal(formatSubmissionDate(null, 'pt', 'Recente'), 'Recente');
  const formatted = formatSubmissionDate(Date.UTC(2026, 11, 9, 14, 30, 0), 'pt', 'Recente');
  assert.ok(formatted.includes('2026'));
});
