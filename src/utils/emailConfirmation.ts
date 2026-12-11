import emailjs from '@emailjs/browser';
import type { AdminFullRegistration } from './adminExport';

export const EMAILJS_PUBLIC_KEY = 'qZSkdXID3doSdEQZg';
export const EMAILJS_SERVICE_ID = 'service_u8bbqyb';
export const EMAILJS_TEMPLATE_ID = 'template_w2ge1lc';

export interface OfficialConfirmationEmailParams {
  to_email: string;
  capitao_nome: string;
  pais: string;
  tag: string;
  lista_pilotos: string;
}

let emailJsInitialized = false;

export function resolveCaptainEmail(entry: AdminFullRegistration): string {
  const fromTeam = entry.team.captainEmail?.trim() ?? '';
  if (fromTeam) return fromTeam;
  return entry.roster?.captainEmail?.trim() ?? '';
}

export function formatDriversListForEmail(entry: AdminFullRegistration): string {
  const lines: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const driver = entry.roster?.drivers?.[i];
    const gamertag = driver?.gamertag?.trim() || entry.team.driverGamertags[i]?.trim() || '—';
    const label = i === 0 ? 'Piloto 1 (Capitão)' : `Piloto ${i + 1}`;
    lines.push(`${label}: ${gamertag}`);
  }
  return lines.join('\n');
}

export function buildOfficialConfirmationEmailParams(
  entry: AdminFullRegistration,
  countryDisplayName?: string,
): OfficialConfirmationEmailParams {
  const toEmail = resolveCaptainEmail(entry);
  const captainRealName =
    entry.roster?.drivers?.[0]?.realName?.trim() ||
    entry.team.captainGamertag?.trim() ||
    'Capitão';
  const countryName =
    (countryDisplayName?.trim() || entry.team.countryName?.trim() || entry.team.countryCode).trim();
  const teamTag = entry.team.teamTag.trim();

  return {
    to_email: toEmail,
    capitao_nome: captainRealName,
    pais: countryName,
    tag: teamTag,
    lista_pilotos: formatDriversListForEmail(entry),
  };
}

export async function sendOfficialConfirmationEmail(
  params: OfficialConfirmationEmailParams,
): Promise<void> {
  if (!params.to_email) {
    throw new Error('E-mail oficial do capitão não informado para esta inscrição.');
  }

  if (!emailJsInitialized) {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    emailJsInitialized = true;
  }

  await emailjs.send(
    EMAILJS_SERVICE_ID,
    EMAILJS_TEMPLATE_ID,
    {
      to_email: params.to_email,
      capitao_nome: params.capitao_nome,
      pais: params.pais,
      tag: params.tag,
      lista_pilotos: params.lista_pilotos,
    },
    { publicKey: EMAILJS_PUBLIC_KEY },
  );
}
