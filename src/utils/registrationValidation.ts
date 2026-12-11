import {
  REGISTERABLE_COUNTRIES,
  getCountryByCode,
  isAutoQualifiedCountry,
  isTeamConfirmed,
  type Region,
  type TeamRecord,
  type TeamStatus,
} from '../data/countries';

export const REQUIRED_DRIVERS = 6;
export const MIN_DRIVERS = 6;
export const MAX_DRIVERS = 6;

// Synchronized verbatim with firebase-blueprint.json
export const COUNTRY_CODE_REGEX = /^[A-Z]{2,3}$/;
export const TEAM_TAG_REGEX = /^[A-Z0-9]{2,6}$/;
export const INSTAGRAM_HANDLE_REGEX = /^[a-zA-Z0-9._]{1,30}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MAX_GAMERTAG_LENGTH = 32;
export const MAX_REAL_NAME_LENGTH = 80;
export const MAX_WHATSAPP_LENGTH = 24;
export const MAX_INSTAGRAM_LENGTH = 31;
export const MAX_EMAIL_LENGTH = 120;
export const MAX_NOTES_LENGTH = 400;

export type DriverRole = 'capitao' | 'titular' | 'reserva';

export interface DriverInput {
  id: string;
  gamertag: string;
  realName: string;
  whatsapp: string;
  instagram: string;
  role: DriverRole;
}

export interface RegistrationFormInput {
  countryCode: string;
  teamTag: string;
  captainEmail: string;
  notes: string;
  drivers: DriverInput[];
}

export interface DriverFieldErrors {
  gamertag?: string;
  realName?: string;
  whatsapp?: string;
  instagram?: string;
}

export interface RegistrationValidationResult {
  valid: boolean;
  countryError?: string;
  teamTagError?: string;
  captainEmailError?: string;
  rosterError?: string;
  notesError?: string;
  driverErrors: Record<string, DriverFieldErrors>;
  totalErrorCount: number;
}

export function createEmptyDriver(index: number): DriverInput {
  const role: DriverRole = index === 0 ? 'capitao' : 'titular';
  return {
    id: `driver-${index + 1}-${Math.random().toString(36).slice(2, 7)}`,
    gamertag: '',
    realName: '',
    whatsapp: '',
    instagram: '',
    role,
  };
}

export function createInitialDrivers(): DriverInput[] {
  return [
    { id: 'driver-1', gamertag: '', realName: '', whatsapp: '', instagram: '', role: 'capitao' },
    { id: 'driver-2', gamertag: '', realName: '', whatsapp: '', instagram: '', role: 'titular' },
    { id: 'driver-3', gamertag: '', realName: '', whatsapp: '', instagram: '', role: 'titular' },
    { id: 'driver-4', gamertag: '', realName: '', whatsapp: '', instagram: '', role: 'titular' },
    { id: 'driver-5', gamertag: '', realName: '', whatsapp: '', instagram: '', role: 'titular' },
    { id: 'driver-6', gamertag: '', realName: '', whatsapp: '', instagram: '', role: 'titular' },
  ];
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const cleaned = normalizeEmail(raw);
  return cleaned.length > 0 && cleaned.length <= MAX_EMAIL_LENGTH && EMAIL_REGEX.test(cleaned);
}

export function extractWhatsappDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function normalizeWhatsapp(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digits = extractWhatsappDigits(trimmed);
  if (!digits) return '';
  return `+${digits}`;
}

export function isValidWhatsapp(raw: string): boolean {
  const digits = extractWhatsappDigits(raw);
  return digits.length >= 10 && digits.length <= 15;
}

export function normalizeInstagram(raw: string): string {
  const stripped = raw
    .trim()
    .replace(/^@+/, '')
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/\/.*$/, '');
  if (!stripped) return '';
  return `@${stripped}`;
}

export function isValidInstagram(raw: string): boolean {
  const normalized = normalizeInstagram(raw);
  if (!normalized) return false;
  const handle = normalized.slice(1);
  return INSTAGRAM_HANDLE_REGEX.test(handle);
}

export function normalizeTeamTag(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export interface ValidationMessageSet {
  selectCountry: string;
  countryAlreadyTaken: string;
  invalidTeamTag: string;
  invalidCaptainEmail: string;
  notesTooLong: string;
  exactDriversRequired: string;
  gamertagRequired: string;
  duplicateGamertag: string;
  realNameRequired: string;
  invalidWhatsapp: string;
  invalidInstagram: string;
}

const DEFAULT_VALIDATION_MESSAGES: ValidationMessageSet = {
  selectCountry: 'Selecione o país que sua seleção irá representar.',
  countryAlreadyTaken: '{country} já possui uma seleção inscrita no grid oficial.',
  invalidTeamTag: 'Informe a sigla da seleção (2 a 6 letras ou números, ex.: BRA).',
  invalidCaptainEmail: 'Informe um e-mail oficial válido do capitão (ex.: capitao@email.com).',
  notesTooLong: 'Observações devem ter no máximo {max} caracteres.',
  exactDriversRequired: 'A seleção precisa registrar exatamente {count} pilotos obrigatórios.',
  gamertagRequired: 'Gamertag obrigatória (2 a {max} caracteres).',
  duplicateGamertag: 'Gamertag duplicada nesta seleção.',
  realNameRequired: 'Informe o nome real completo do piloto (mín. 3 caracteres).',
  invalidWhatsapp: 'WhatsApp inválido. Use DDI + DDD + número (10 a 15 dígitos).',
  invalidInstagram: 'Instagram inválido (ex.: @piloto_frl, apenas letras, números, . ou _).',
};

function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}

export function validateTeamRegistration(
  input: RegistrationFormInput,
  takenCountryCodes: readonly string[] = [],
  editingCountryCode?: string | null,
  messages: ValidationMessageSet = DEFAULT_VALIDATION_MESSAGES,
  getCountryDisplayName?: (countryCode: string, fallbackName: string) => string,
): RegistrationValidationResult {
  const driverErrors: Record<string, DriverFieldErrors> = {};
  let totalErrorCount = 0;

  const countryCode = input.countryCode.trim().toUpperCase();
  const country = getCountryByCode(countryCode);
  let countryError: string | undefined;

  const isSameAsEditing =
    Boolean(editingCountryCode) && editingCountryCode!.toUpperCase() === countryCode;

  if (
    !countryCode ||
    !COUNTRY_CODE_REGEX.test(countryCode) ||
    !country ||
    (!isSameAsEditing && isAutoQualifiedCountry(countryCode))
  ) {
    countryError = messages.selectCountry;
    totalErrorCount += 1;
  } else {
    const normalizedTaken = takenCountryCodes.map((c) => c.toUpperCase());
    if (!isSameAsEditing && normalizedTaken.includes(countryCode)) {
      const displayName = getCountryDisplayName
        ? getCountryDisplayName(country.code, country.name)
        : country.name;
      countryError = interpolate(messages.countryAlreadyTaken, { country: displayName });
      totalErrorCount += 1;
    }
  }

  const cleanTag = normalizeTeamTag(input.teamTag);
  let teamTagError: string | undefined;
  if (!cleanTag || !TEAM_TAG_REGEX.test(cleanTag)) {
    teamTagError = messages.invalidTeamTag;
    totalErrorCount += 1;
  }

  let captainEmailError: string | undefined;
  if (!isValidEmail(input.captainEmail)) {
    captainEmailError = messages.invalidCaptainEmail;
    totalErrorCount += 1;
  }

  let notesError: string | undefined;
  if (input.notes.trim().length > MAX_NOTES_LENGTH) {
    notesError = interpolate(messages.notesTooLong, { max: MAX_NOTES_LENGTH });
    totalErrorCount += 1;
  }

  let rosterError: string | undefined;
  if (input.drivers.length !== REQUIRED_DRIVERS) {
    rosterError = interpolate(messages.exactDriversRequired, { count: REQUIRED_DRIVERS });
    totalErrorCount += 1;
  }

  const seenGamertags = new Set<string>();

  for (const driver of input.drivers) {
    const errors: DriverFieldErrors = {};
    const gamertag = driver.gamertag.trim();
    const realName = driver.realName.trim();

    if (gamertag.length < 2 || gamertag.length > MAX_GAMERTAG_LENGTH) {
      errors.gamertag = interpolate(messages.gamertagRequired, { max: MAX_GAMERTAG_LENGTH });
      totalErrorCount += 1;
    } else {
      const lowered = gamertag.toLowerCase();
      if (seenGamertags.has(lowered)) {
        errors.gamertag = messages.duplicateGamertag;
        totalErrorCount += 1;
      } else {
        seenGamertags.add(lowered);
      }
    }

    if (realName.length < 3 || realName.length > MAX_REAL_NAME_LENGTH) {
      errors.realName = messages.realNameRequired;
      totalErrorCount += 1;
    }

    if (!isValidWhatsapp(driver.whatsapp)) {
      errors.whatsapp = messages.invalidWhatsapp;
      totalErrorCount += 1;
    }

    if (!isValidInstagram(driver.instagram)) {
      errors.instagram = messages.invalidInstagram;
      totalErrorCount += 1;
    }

    if (Object.keys(errors).length > 0) {
      driverErrors[driver.id] = errors;
    }
  }

  return {
    valid: totalErrorCount === 0,
    countryError,
    teamTagError,
    captainEmailError,
    rosterError,
    notesError,
    driverErrors,
    totalErrorCount,
  };
}

export interface SanitizedTeamPayload {
  countryCode: string;
  countryName: string;
  region: Region;
  teamTag: string;
  captainEmail: string;
  captainGamertag: string;
  driverGamertags: string[];
  drivers: SanitizedDriverRecord[];
  driverCount: number;
  notes: string;
  status: TeamStatus;
  isPublic: false;
  ownerId: string;
}

export interface SanitizedDriverRecord {
  gamertag: string;
  realName: string;
  whatsapp: string;
  instagram: string;
  role: DriverRole;
}

export interface SanitizedPrivateRosterPayload {
  countryCode: string;
  ownerId: string;
  captainEmail: string;
  notes: string;
  drivers: SanitizedDriverRecord[];
}

export function buildRegistrationPayloads(
  input: RegistrationFormInput,
  ownerId = 'public',
  captainEmailFallback = '',
  existingStatus: TeamStatus = 'pendente',
): {
  teamPayload: SanitizedTeamPayload;
  privateRoster: SanitizedPrivateRosterPayload;
} {
  const countryCode = input.countryCode.trim().toUpperCase();
  const country = getCountryByCode(countryCode);
  if (!country) {
    throw new Error(`País inválido: ${countryCode}`);
  }

  const boundedDrivers = input.drivers.slice(0, MAX_DRIVERS);
  const sanitizedDrivers: SanitizedDriverRecord[] = boundedDrivers.map((d, idx) => ({
    gamertag: d.gamertag.trim().slice(0, MAX_GAMERTAG_LENGTH),
    realName: d.realName.trim().slice(0, MAX_REAL_NAME_LENGTH),
    whatsapp: normalizeWhatsapp(d.whatsapp).slice(0, MAX_WHATSAPP_LENGTH),
    instagram: normalizeInstagram(d.instagram).slice(0, MAX_INSTAGRAM_LENGTH),
    role: idx === 0 ? 'capitao' : d.role === 'reserva' ? 'reserva' : 'titular',
  }));

  const teamTag = normalizeTeamTag(input.teamTag) || country.tag;
  const driverGamertags = sanitizedDrivers.map((d) => d.gamertag);
  const sanitizedNotes = input.notes.trim().slice(0, MAX_NOTES_LENGTH);
  const sanitizedCaptainEmail = normalizeEmail(
    input.captainEmail || captainEmailFallback,
  ).slice(0, MAX_EMAIL_LENGTH);
  const safeOwnerId = ownerId.trim() || 'public';

  return {
    teamPayload: {
      countryCode: country.code,
      countryName: country.name,
      region: country.region,
      teamTag,
      captainEmail: sanitizedCaptainEmail,
      captainGamertag: sanitizedDrivers[0]?.gamertag ?? '',
      driverGamertags,
      drivers: sanitizedDrivers,
      driverCount: sanitizedDrivers.length,
      notes: sanitizedNotes,
      status: existingStatus,
      isPublic: false,
      ownerId: safeOwnerId,
    },
    privateRoster: {
      countryCode: country.code,
      ownerId: safeOwnerId,
      captainEmail: sanitizedCaptainEmail,
      notes: sanitizedNotes,
      drivers: sanitizedDrivers,
    },
  };
}

export function filterTeams(
  teams: readonly TeamRecord[],
  regionFilter: Region | 'Todas',
  searchQuery: string,
): TeamRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return teams.filter((team) => {
    if (team.status === 'cancelada') return false;
    if (regionFilter !== 'Todas' && team.region !== regionFilter) return false;
    if (!q) return true;
    const inCountry = team.countryName.toLowerCase().includes(q);
    const inTag = team.teamTag.toLowerCase().includes(q);
    const inCode = team.countryCode.toLowerCase().includes(q);
    const inDrivers = team.driverGamertags.some((g) => g.toLowerCase().includes(q));
    return inCountry || inTag || inCode || inDrivers;
  });
}

export interface AdminGridStats {
  registeredNations: number;
  confirmedNations: number;
  totalDrivers: number;
  availableCountriesCount: number;
}

export function computeAdminGridStats(teams: readonly TeamRecord[]): AdminGridStats {
  const active = teams.filter((t) => t.status !== 'cancelada');
  const confirmedNations = active.filter((t) => isTeamConfirmed(t.status)).length;
  const totalDrivers = active.reduce((sum, t) => sum + t.driverCount, 0);
  const takenSet = new Set(active.map((t) => t.countryCode.toUpperCase()));
  const availableCountriesCount = REGISTERABLE_COUNTRIES.filter(
    (c) => !takenSet.has(c.code),
  ).length;

  return {
    registeredNations: active.length,
    confirmedNations,
    totalDrivers,
    availableCountriesCount,
  };
}
