import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES, REGIONS } from '../data/countries';
import { DAYTONA_2026_PHOTOS } from '../data/daytona2026';
import { LEMANS_CORNERS } from '../data/lemansTrack';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  formatTemplate,
  getLocalizedCountryName,
  getLocalizedRegionName,
  resolveInitialLocale,
} from './index';
import {
  createInitialDrivers,
  validateTeamRegistration,
} from '../utils/registrationValidation';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') return [prefix];
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => collectKeys(item, `${prefix}[${idx}]`));
  }
  const record = obj as Record<string, unknown>;
  return Object.keys(record)
    .sort()
    .flatMap((key) => collectKeys(record[key], prefix ? `${prefix}.${key}` : key));
}

function getValueAtPath(obj: unknown, path: string): unknown {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

test('all 8 supported locales have 100% key parity and non-empty strings', () => {
  assert.equal(SUPPORTED_LOCALES.length, 8);
  const baselineKeys = collectKeys(TRANSLATIONS.pt);
  assert.ok(baselineKeys.length > 120, 'Expected rich translation dictionary');

  for (const opt of SUPPORTED_LOCALES) {
    const dict = TRANSLATIONS[opt.code];
    assert.ok(dict, `Missing dictionary for ${opt.code}`);
    const localeKeys = collectKeys(dict);
    assert.deepEqual(
      localeKeys,
      baselineKeys,
      `Key mismatch in locale "${opt.code}"`,
    );

    for (const key of baselineKeys) {
      const val = getValueAtPath(dict, key);
      assert.equal(typeof val, 'string', `Expected string at ${opt.code}.${key}`);
      assert.ok(
        (val as string).trim().length > 0,
        `Empty translation at ${opt.code}.${key}`,
      );
    }
  }
});

test('all 12 Le Mans corners and all 8 Daytona 2026 photos are translated in every locale', () => {
  for (const opt of SUPPORTED_LOCALES) {
    const dict = TRANSLATIONS[opt.code];

    for (const corner of LEMANS_CORNERS) {
      const tr = dict.lemans3d.corners[corner.id];
      assert.ok(tr, `Missing corner "${corner.id}" in locale "${opt.code}"`);
      assert.ok(tr.name.length > 1);
      assert.ok(tr.sector.length > 1);
      assert.ok(tr.speedProfile.length > 1);
      assert.ok(tr.description.length > 10);
    }

    for (const photo of DAYTONA_2026_PHOTOS) {
      const tr = dict.daytona2026.photos[photo.id];
      assert.ok(tr, `Missing Daytona photo "${photo.id}" in locale "${opt.code}"`);
      assert.ok(tr.alt.length > 5);
      assert.ok(tr.caption.length > 5);
    }
  }
});

test('localized country and region names resolve cleanly for all 35 countries across all locales', () => {
  for (const opt of SUPPORTED_LOCALES) {
    for (const region of REGIONS) {
      const regionName = getLocalizedRegionName(region, opt.code);
      assert.ok(regionName.trim().length > 0);
    }

    for (const country of COUNTRIES) {
      const name = getLocalizedCountryName(country.code, opt.code);
      assert.ok(name.trim().length > 0);
    }
  }

  assert.equal(getLocalizedCountryName('BR', 'pt'), 'Brasil');
  assert.equal(getLocalizedCountryName('BR', 'en'), 'Brazil');
  assert.equal(getLocalizedCountryName('FR', 'fr'), 'France');
  assert.equal(getLocalizedCountryName('DE', 'de'), 'Deutschland');
  assert.equal(getLocalizedCountryName('JP', 'ja'), '日本');
});

test('resolveInitialLocale prioritizes query param, then stored locale, then Portuguese default', () => {
  assert.equal(resolveInitialLocale({ queryLang: 'ja', storedLang: 'en' }), 'ja');
  assert.equal(resolveInitialLocale({ queryLang: 'FR-FR', storedLang: 'pt' }), 'fr');
  assert.equal(resolveInitialLocale({ queryLang: 'xx', storedLang: 'es' }), 'es');
  assert.equal(resolveInitialLocale({ queryLang: null, storedLang: 'id' }), 'id');
  assert.equal(resolveInitialLocale({ queryLang: 'invalid', storedLang: 'nope' }), DEFAULT_LOCALE);
  assert.equal(resolveInitialLocale(), 'pt');
});

test('formatTemplate substitutes placeholders safely', () => {
  assert.equal(
    formatTemplate('Team {country} ({count} drivers)', { country: 'France', count: 6 }),
    'Team France (6 drivers)',
  );
  assert.equal(formatTemplate('No vars {missing}', {}), 'No vars {missing}');
});

test('validateTeamRegistration supports localized validation error messages', () => {
  const resEn = validateTeamRegistration(
    {
      countryCode: '',
      teamTag: '',
      captainEmail: '',
      notes: '',
      drivers: createInitialDrivers(),
    },
    [],
    null,
    TRANSLATIONS.en.validation,
  );
  assert.equal(resEn.valid, false);
  assert.equal(resEn.countryError, TRANSLATIONS.en.validation.selectCountry);
  assert.equal(resEn.teamTagError, TRANSLATIONS.en.validation.invalidTeamTag);
  assert.equal(resEn.captainEmailError, TRANSLATIONS.en.validation.invalidCaptainEmail);
  assert.equal(
    resEn.driverErrors['driver-1']?.whatsapp,
    TRANSLATIONS.en.validation.invalidWhatsapp,
  );

  const resJa = validateTeamRegistration(
    {
      countryCode: 'FR',
      teamTag: 'FRA',
      captainEmail: 'captain@example.com',
      notes: '',
      drivers: createInitialDrivers(),
    },
    ['FR'],
    null,
    TRANSLATIONS.ja.validation,
    (code) => getLocalizedCountryName(code, 'ja'),
  );
  assert.ok(resJa.countryError?.includes('フランス'));
});
