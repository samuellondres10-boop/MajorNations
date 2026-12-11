import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMAILJS_PUBLIC_KEY,
  EMAILJS_SERVICE_ID,
  EMAILJS_TEMPLATE_ID,
  buildOfficialConfirmationEmailParams,
  formatDriversListForEmail,
  resolveCaptainEmail,
} from './emailConfirmation';
import type { AdminFullRegistration } from './adminExport';

const sampleRegistration: AdminFullRegistration = {
  team: {
    docId: 'doc-br-1',
    countryCode: 'BR',
    countryName: 'Brasil',
    region: 'América do Sul',
    teamTag: 'BRA',
    captainEmail: 'vikzin.oficial@hyperone.gg',
    captainGamertag: 'Vikzin',
    driverGamertags: ['Vikzin', 'Lanzin', 'DanielDK', 'Gabriel Koba', 'Lima', 'Kauanzin'],
    driverCount: 6,
    status: 'pendente',
    isPublic: false,
    ownerId: 'public',
  },
  roster: {
    countryCode: 'BR',
    ownerId: 'public',
    captainEmail: 'fallback@hyperone.gg',
    notes: 'Livery Brasil Le Mans',
    drivers: [
      { gamertag: 'Vikzin', realName: 'Vitor Silva', whatsapp: '+5511999990001', instagram: '@vikzin', role: 'capitao' },
      { gamertag: 'Lanzin', realName: 'Lucas Andrade', whatsapp: '+5511999990002', instagram: '@lanzin', role: 'titular' },
      { gamertag: 'DanielDK', realName: 'Daniel Costa', whatsapp: '+5511999990003', instagram: '@danieldk', role: 'titular' },
      { gamertag: 'Gabriel Koba', realName: 'Gabriel Koba', whatsapp: '+5511999990004', instagram: '@koba', role: 'titular' },
      { gamertag: 'Lima', realName: 'Mateus Lima', whatsapp: '+5511999990005', instagram: '@lima', role: 'titular' },
      { gamertag: 'Kauanzin', realName: 'Kauan Rocha', whatsapp: '+5511999990006', instagram: '@kauanzin', role: 'titular' },
    ],
  },
};

test('EmailJS credentials match the exact configured Public Key, Service ID, and Template ID', () => {
  assert.equal(EMAILJS_PUBLIC_KEY, 'qZSkdXID3doSdEQZg');
  assert.equal(EMAILJS_SERVICE_ID, 'service_u8bbqyb');
  assert.equal(EMAILJS_TEMPLATE_ID, 'template_w2ge1lc');
});

test('resolveCaptainEmail prefers team.captainEmail and falls back to roster.captainEmail', () => {
  assert.equal(resolveCaptainEmail(sampleRegistration), 'vikzin.oficial@hyperone.gg');

  const rosterOnly: AdminFullRegistration = {
    ...sampleRegistration,
    team: { ...sampleRegistration.team, captainEmail: '' },
  };
  assert.equal(resolveCaptainEmail(rosterOnly), 'fallback@hyperone.gg');
});

test('formatDriversListForEmail lists all 6 drivers from Piloto 1 (Capitão) to Piloto 6 with gamertags', () => {
  const formatted = formatDriversListForEmail(sampleRegistration);
  assert.equal(
    formatted,
    [
      'Piloto 1 (Capitão): Vikzin',
      'Piloto 2: Lanzin',
      'Piloto 3: DanielDK',
      'Piloto 4: Gabriel Koba',
      'Piloto 5: Lima',
      'Piloto 6: Kauanzin',
    ].join('\n'),
  );
});

test('buildOfficialConfirmationEmailParams returns exact template keys required by EmailJS', () => {
  const params = buildOfficialConfirmationEmailParams(sampleRegistration);
  assert.deepEqual(Object.keys(params).sort(), [
    'capitao_nome',
    'lista_pilotos',
    'pais',
    'tag',
    'to_email',
  ]);
  assert.equal(params.to_email, 'vikzin.oficial@hyperone.gg');
  assert.equal(params.capitao_nome, 'Vitor Silva');
  assert.equal(params.pais, 'Brasil');
  assert.equal(params.tag, 'BRA');
  assert.ok(params.lista_pilotos.includes('Piloto 1 (Capitão): Vikzin'));
  assert.ok(params.lista_pilotos.includes('Piloto 6: Kauanzin'));
});
