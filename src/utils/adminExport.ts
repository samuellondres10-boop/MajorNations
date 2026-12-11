import {
  isTeamConfirmed,
  isTeamPending,
  type Region,
  type TeamRecord,
  type TeamStatus,
} from '../data/countries';
import type { LocaleCode } from '../i18n/types';
import type { SanitizedDriverRecord } from './registrationValidation';

export const ORGANIZER_EMAIL = 'samuellondres10@gmail.com';

export function isAuthorizedOrganizerAccount(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined,
): boolean {
  if (!emailVerified || !email) return false;
  return email.trim().toLowerCase() === ORGANIZER_EMAIL.toLowerCase();
}

export interface AdminPrivateRoster {
  countryCode: string;
  ownerId: string;
  captainEmail: string;
  notes: string;
  drivers: SanitizedDriverRecord[];
  createdAtMs?: number | null;
  updatedAtMs?: number | null;
}

export interface AdminFullRegistration {
  team: TeamRecord;
  roster: AdminPrivateRoster | null;
  rosterLoading?: boolean;
}

const LOCALE_INTL_MAP: Record<LocaleCode, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  ja: 'ja-JP',
  id: 'id-ID',
};

export function formatSubmissionDate(
  timestampMs: number | null | undefined,
  locale: LocaleCode,
  fallback: string,
): string {
  if (typeof timestampMs !== 'number' || !Number.isFinite(timestampMs) || timestampMs <= 0) {
    return fallback;
  }
  try {
    return new Intl.DateTimeFormat(LOCALE_INTL_MAP[locale] ?? 'pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestampMs));
  } catch {
    return new Date(timestampMs).toISOString().slice(0, 16).replace('T', ' ');
  }
}

/**
 * RFC 4180 CSV cell escaping with OWASP spreadsheet formula injection guard.
 */
export function escapeCsvCell(rawValue: string | number | null | undefined): string {
  let str = rawValue == null ? '' : String(rawValue);
  str = str.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Neutralize spreadsheet formula triggers (=, +, -, @, tab)
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }

  return `"${str.replace(/"/g, '""')}"`;
}

export interface AdminFormatOptions {
  locale: LocaleCode;
  getCountryName: (code: string) => string;
  getRegionName: (region: Region) => string;
  getStatusLabel: (status: TeamStatus) => string;
  getRoleLabel: (role: 'capitao' | 'titular' | 'reserva') => string;
  labels: {
    country: string;
    countryCode: string;
    tag: string;
    region: string;
    status: string;
    submittedAt: string;
    captainEmail: string;
    notes: string;
    noNotes: string;
    notAvailable: string;
    driversHeading: string;
    driverColPrefix: string;
    gamertag: string;
    realName: string;
    whatsapp: string;
    instagram: string;
  };
}

export function buildRegistrationsCsv(
  entries: readonly AdminFullRegistration[],
  options: AdminFormatOptions,
): string {
  const { locale, getCountryName, getRegionName, getStatusLabel, labels } = options;

  const baseHeaders = [
    labels.country,
    labels.countryCode,
    labels.tag,
    labels.region,
    labels.status,
    labels.submittedAt,
    labels.captainEmail,
    labels.notes,
  ];

  const driverHeaders: string[] = [];
  for (let i = 1; i <= 6; i += 1) {
    const prefix = `${labels.driverColPrefix} ${i}`;
    driverHeaders.push(
      `${prefix} - ${labels.gamertag}`,
      `${prefix} - ${labels.realName}`,
      `${prefix} - ${labels.whatsapp}`,
      `${prefix} - ${labels.instagram}`,
    );
  }

  const rows: string[] = [
    [...baseHeaders, ...driverHeaders].map(escapeCsvCell).join(','),
  ];

  for (const entry of entries) {
    const { team, roster } = entry;
    const submittedMs = team.createdAtMs ?? roster?.createdAtMs ?? null;
    const submittedText = formatSubmissionDate(submittedMs, locale, labels.notAvailable);
    const countryDisplay = getCountryName(team.countryCode) || team.countryName;

    const captainEmail = team.captainEmail?.trim() || roster?.captainEmail?.trim() || '';
    const baseCells = [
      countryDisplay,
      team.countryCode,
      team.teamTag,
      getRegionName(team.region),
      getStatusLabel(team.status),
      submittedText,
      captainEmail,
      roster?.notes || '',
    ];

    const driverCells: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const driver = roster?.drivers[i];
      const fallbackGamertag = team.driverGamertags[i] ?? '';
      driverCells.push(
        driver?.gamertag ?? fallbackGamertag,
        driver?.realName ?? '',
        driver?.whatsapp ?? '',
        driver?.instagram ?? '',
      );
    }

    rows.push([...baseCells, ...driverCells].map(escapeCsvCell).join(','));
  }

  // UTF-8 BOM ensures Excel and Google Sheets preserve accented / CJK characters cleanly
  return `\uFEFF${rows.join('\r\n')}`;
}

export function formatTeamClipboardText(
  entry: AdminFullRegistration,
  options: AdminFormatOptions,
): string {
  const { locale, getCountryName, getRegionName, getStatusLabel, getRoleLabel, labels } = options;
  const { team, roster } = entry;

  const submittedMs = team.createdAtMs ?? roster?.createdAtMs ?? null;
  const submittedText = formatSubmissionDate(submittedMs, locale, labels.notAvailable);
  const countryDisplay = getCountryName(team.countryCode) || team.countryName;

  const lines: string[] = [
    'MAJOR NATIONS FRANCE 2027 — HYPERONE',
    `${labels.country}: ${countryDisplay} (${team.countryCode})`,
    `${labels.tag}: ${team.teamTag}`,
    `${labels.region}: ${getRegionName(team.region)}`,
    `${labels.status}: ${getStatusLabel(team.status)}`,
    `${labels.submittedAt}: ${submittedText}`,
  ];

  const captainEmail = team.captainEmail?.trim() || roster?.captainEmail?.trim() || '';
  if (captainEmail) {
    lines.push(`${labels.captainEmail}: ${captainEmail}`);
  }

  lines.push('', labels.driversHeading);

  for (let i = 0; i < 6; i += 1) {
    const slot = String(i + 1).padStart(2, '0');
    const driver = roster?.drivers[i];
    if (driver) {
      const roleText = getRoleLabel(driver.role);
      lines.push(
        `${slot}. [${roleText}] ${driver.gamertag} — ${driver.realName} | ${labels.whatsapp}: ${driver.whatsapp} | ${labels.instagram}: ${driver.instagram}`,
      );
    } else if (team.driverGamertags[i]) {
      lines.push(`${slot}. ${team.driverGamertags[i]}`);
    }
  }

  lines.push(
    '',
    `${labels.notes}: ${roster?.notes?.trim() ? roster.notes.trim() : labels.noNotes}`,
  );

  return lines.join('\n');
}

export function filterAdminRegistrations(
  entries: readonly AdminFullRegistration[],
  region: Region | 'Todas',
  status: TeamStatus | 'todos',
  searchQuery: string,
  getCountryName?: (code: string) => string,
): AdminFullRegistration[] {
  const q = searchQuery.trim().toLowerCase();

  return entries.filter((entry) => {
    const { team, roster } = entry;
    if (region !== 'Todas' && team.region !== region) return false;
    if (status !== 'todos') {
      if (status === 'pendente' || status === 'em_analise') {
        if (!isTeamPending(team.status)) return false;
      } else if (status === 'confirmado' || status === 'confirmada') {
        if (!isTeamConfirmed(team.status)) return false;
      } else if (team.status !== status) {
        return false;
      }
    }
    if (!q) return true;

    const localizedCountry = getCountryName ? getCountryName(team.countryCode).toLowerCase() : '';
    const haystacks: string[] = [
      team.countryName.toLowerCase(),
      localizedCountry,
      team.countryCode.toLowerCase(),
      team.teamTag.toLowerCase(),
      (team.captainEmail ?? '').toLowerCase(),
      team.captainGamertag.toLowerCase(),
      ...team.driverGamertags.map((g) => g.toLowerCase()),
    ];

    if (roster) {
      haystacks.push(roster.captainEmail.toLowerCase(), roster.notes.toLowerCase());
      for (const d of roster.drivers) {
        haystacks.push(
          d.gamertag.toLowerCase(),
          d.realName.toLowerCase(),
          d.whatsapp.toLowerCase(),
          d.instagram.toLowerCase(),
        );
      }
    }

    return haystacks.some((item) => item.includes(q));
  });
}
