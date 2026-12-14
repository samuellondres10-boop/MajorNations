import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DRIVERS,
  MIN_DRIVERS,
  buildRegistrationPayloads,
  computeAdminGridStats,
  filterTeams,
  isValidEmail,
  isValidInstagram,
  isValidWhatsapp,
  normalizeEmail,
  normalizeInstagram,
  normalizeWhatsapp,
  validateTeamRegistration,
  type DriverInput,
} from './registrationValidation';
import {
  DAYTONA_2026_CHAMPION,
  DAYTONA_2026_PHOTOS,
  getNextGalleryIndex,
  getPrevGalleryIndex,
} from '../data/daytona2026';
import { REGISTERABLE_COUNTRIES, getCountryByCode } from '../data/countries';

function makeValidDrivers(count: number): DriverInput[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `d-${idx + 1}`,
    gamertag: `Pilot_${idx + 1}`,
    realName: `Piloto Sobrenome ${idx + 1}`,
    whatsapp: `+55 11 99999-000${idx}`,
    instagram: `@pilot_frl_${idx + 1}`,
    role: idx === 0 ? 'capitao' : idx < 4 ? 'titular' : 'reserva',
  }));
}

test('excludes already-qualified Brazil and Mexico from registerable countries and new registrations', () => {
  const codes = REGISTERABLE_COUNTRIES.map((c) => c.code);
  assert.equal(codes.includes('BR'), false);
  assert.equal(codes.includes('MX'), false);
  assert.equal(codes.includes('FR'), true);
  assert.equal(codes.includes('MM'), true);
  assert.equal(getCountryByCode('MM')?.name, 'Myanmar');
  assert.equal(getCountryByCode('MM')?.tag, 'MMR');
  assert.ok(getCountryByCode('BR'));
  assert.ok(getCountryByCode('MX'));

  const brRes = validateTeamRegistration({
    countryCode: 'BR',
    teamTag: 'BRA',
    captainEmail: 'captain.br@example.com',
    notes: '',
    drivers: makeValidDrivers(MAX_DRIVERS),
  });
  assert.equal(brRes.valid, false);
  assert.ok(brRes.countryError);

  const mxRes = validateTeamRegistration({
    countryCode: 'MX',
    teamTag: 'MEX',
    captainEmail: 'captain.mx@example.com',
    notes: '',
    drivers: makeValidDrivers(MAX_DRIVERS),
  });
  assert.equal(mxRes.valid, false);
  assert.ok(mxRes.countryError);
});

test('enforces exactly 6 required drivers and required captainEmail', () => {
  const tooFew = validateTeamRegistration({
    countryCode: 'FR',
    teamTag: 'FRA',
    captainEmail: 'captain.fr@example.com',
    notes: '',
    drivers: makeValidDrivers(MIN_DRIVERS - 1),
  });
  assert.equal(tooFew.valid, false);
  assert.ok(tooFew.rosterError);

  const missingEmail = validateTeamRegistration({
    countryCode: 'FR',
    teamTag: 'FRA',
    captainEmail: 'not-an-email',
    notes: '',
    drivers: makeValidDrivers(MAX_DRIVERS),
  });
  assert.equal(missingEmail.valid, false);
  assert.ok(missingEmail.captainEmailError);

  const exactSix = validateTeamRegistration({
    countryCode: 'FR',
    teamTag: 'FRA',
    captainEmail: 'captain.fr@example.com',
    notes: '',
    drivers: makeValidDrivers(MAX_DRIVERS),
  });
  assert.equal(exactSix.valid, true);
  assert.equal(exactSix.totalErrorCount, 0);

  const tooMany = validateTeamRegistration({
    countryCode: 'FR',
    teamTag: 'FRA',
    captainEmail: 'captain.fr@example.com',
    notes: '',
    drivers: makeValidDrivers(MAX_DRIVERS + 1),
  });
  assert.equal(tooMany.valid, false);
  assert.ok(tooMany.rosterError);
});

test('validates and normalizes Email, WhatsApp, and Instagram formats', () => {
  assert.equal(isValidEmail('capitao br@hyperone.gg'), false);
  assert.equal(isValidEmail('captain.br@hyperone.gg'), true);
  assert.equal(normalizeEmail('  Captain.BR@HyperOne.GG  '), 'captain.br@hyperone.gg');
  assert.equal(isValidEmail('sem-arroba.com'), false);

  assert.equal(isValidWhatsapp('+55 (11) 98765-4321'), true);
  assert.equal(normalizeWhatsapp('55 11 98765-4321'), '+5511987654321');
  assert.equal(isValidWhatsapp('12345'), false);

  assert.equal(isValidInstagram('@vikzin.frl'), true);
  assert.equal(isValidInstagram('https://instagram.com/liveira_frl/'), true);
  assert.equal(normalizeInstagram('https://instagram.com/liveira_frl/'), '@liveira_frl');
  assert.equal(isValidInstagram('handle invalido!'), false);
});

test('builds sanitized team payload with captainEmail, status pendente, inline 6 drivers, notes, and default public ownerId', () => {
  const { teamPayload, privateRoster } = buildRegistrationPayloads({
    countryCode: 'fr',
    teamTag: 'fra!',
    captainEmail: '  Capitao.FR@Example.COM  ',
    notes: '  Livery tricolor Le Mans  ',
    drivers: makeValidDrivers(6),
  });

  assert.equal(teamPayload.countryCode, 'FR');
  assert.equal(teamPayload.countryName, 'França');
  assert.equal(teamPayload.teamTag, 'FRA');
  assert.equal(teamPayload.captainEmail, 'capitao.fr@example.com');
  assert.equal(teamPayload.status, 'pendente');
  assert.equal(teamPayload.isPublic, false);
  assert.equal(teamPayload.ownerId, 'public');
  assert.equal(teamPayload.driverCount, 6);
  assert.equal(teamPayload.drivers.length, 6);
  assert.equal(teamPayload.drivers[0].role, 'capitao');
  assert.equal(teamPayload.notes, 'Livery tricolor Le Mans');

  assert.equal(privateRoster.countryCode, 'FR');
  assert.equal(privateRoster.captainEmail, 'capitao.fr@example.com');
  assert.equal(privateRoster.drivers.length, 6);
  assert.equal(privateRoster.notes, 'Livery tricolor Le Mans');
});

test('filters admin teams by region/search and computes admin stats', () => {
  const sample = [
    {
      countryCode: 'BR',
      countryName: 'Brasil',
      region: 'América do Sul' as const,
      teamTag: 'BRA',
      captainGamertag: 'Vikzin',
      driverGamertags: ['Vikzin', 'Lanzin', 'DanielDK', 'Gabriel Koba'],
      driverCount: 4,
      status: 'confirmada' as const,
      isPublic: false,
      ownerId: 'u1',
    },
    {
      countryCode: 'FR',
      countryName: 'França',
      region: 'Europa' as const,
      teamTag: 'FRA',
      captainGamertag: 'Pierre_FRL',
      driverGamertags: ['Pierre_FRL', 'Hugo86', 'LucasS15', 'TheoGT', 'LeoLM'],
      driverCount: 5,
      status: 'em_analise' as const,
      isPublic: false,
      ownerId: 'u2',
    },
  ];

  assert.equal(filterTeams(sample, 'Europa', '').length, 1);
  assert.equal(filterTeams(sample, 'Todas', 'vikzin')[0].countryCode, 'BR');
  const stats = computeAdminGridStats(sample);
  assert.equal(stats.registeredNations, 2);
  assert.equal(stats.confirmedNations, 1);
  assert.equal(stats.totalDrivers, 9);
});

test('Daytona 2026 champion data and gallery navigation wrap cleanly', () => {
  assert.equal(DAYTONA_2026_CHAMPION.country, 'Brasil');
  assert.equal(DAYTONA_2026_CHAMPION.strategist, 'Liveira');
  assert.deepEqual(DAYTONA_2026_CHAMPION.drivers, [
    'Vikzin',
    'Lanzin',
    'DanielDK',
    'Gabriel Koba',
    'Lima',
    'Kauanzin',
  ]);
  assert.equal(DAYTONA_2026_PHOTOS.length, 8);
  assert.equal(getNextGalleryIndex(7, 8), 0);
  assert.equal(getPrevGalleryIndex(0, 8), 7);
});
