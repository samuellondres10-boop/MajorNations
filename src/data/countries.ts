export type Region =
  | 'América do Sul'
  | 'América do Norte'
  | 'Europa'
  | 'Ásia'
  | 'Oceania'
  | 'África';

export interface CountryOption {
  code: string; // ISO-2 uppercase (e.g., FR)
  tag: string; // 3-letter racing code (e.g., FRA)
  name: string; // Portuguese name
  region: Region;
}

export const REGIONS: readonly Region[] = [
  'América do Sul',
  'América do Norte',
  'Europa',
  'Ásia',
  'Oceania',
  'África',
] as const;

export const COUNTRIES: readonly CountryOption[] = [
  { code: 'BR', tag: 'BRA', name: 'Brasil', region: 'América do Sul' },
  { code: 'AR', tag: 'ARG', name: 'Argentina', region: 'América do Sul' },
  { code: 'VE', tag: 'VEN', name: 'Venezuela', region: 'América do Sul' },
  { code: 'CL', tag: 'CHL', name: 'Chile', region: 'América do Sul' },
  { code: 'CO', tag: 'COL', name: 'Colômbia', region: 'América do Sul' },
  { code: 'UY', tag: 'URY', name: 'Uruguai', region: 'América do Sul' },
  { code: 'PE', tag: 'PER', name: 'Peru', region: 'América do Sul' },
  { code: 'PY', tag: 'PRY', name: 'Paraguai', region: 'América do Sul' },
  { code: 'EC', tag: 'ECU', name: 'Equador', region: 'América do Sul' },
  { code: 'US', tag: 'USA', name: 'Estados Unidos', region: 'América do Norte' },
  { code: 'MX', tag: 'MEX', name: 'México', region: 'América do Norte' },
  { code: 'CA', tag: 'CAN', name: 'Canadá', region: 'América do Norte' },
  { code: 'FR', tag: 'FRA', name: 'França', region: 'Europa' },
  { code: 'PT', tag: 'PRT', name: 'Portugal', region: 'Europa' },
  { code: 'ES', tag: 'ESP', name: 'Espanha', region: 'Europa' },
  { code: 'IT', tag: 'ITA', name: 'Itália', region: 'Europa' },
  { code: 'DE', tag: 'DEU', name: 'Alemanha', region: 'Europa' },
  { code: 'GB', tag: 'GBR', name: 'Reino Unido', region: 'Europa' },
  { code: 'NL', tag: 'NLD', name: 'Países Baixos', region: 'Europa' },
  { code: 'PL', tag: 'POL', name: 'Polônia', region: 'Europa' },
  { code: 'SE', tag: 'SWE', name: 'Suécia', region: 'Europa' },
  { code: 'BE', tag: 'BEL', name: 'Bélgica', region: 'Europa' },
  { code: 'CH', tag: 'CHE', name: 'Suíça', region: 'Europa' },
  { code: 'JP', tag: 'JPN', name: 'Japão', region: 'Ásia' },
  { code: 'KR', tag: 'KOR', name: 'Coreia do Sul', region: 'Ásia' },
  { code: 'ID', tag: 'IDN', name: 'Indonésia', region: 'Ásia' },
  { code: 'MY', tag: 'MYS', name: 'Malásia', region: 'Ásia' },
  { code: 'TH', tag: 'THA', name: 'Tailândia', region: 'Ásia' },
  { code: 'PH', tag: 'PHL', name: 'Filipinas', region: 'Ásia' },
  { code: 'MM', tag: 'MMR', name: 'Myanmar', region: 'Ásia' },
  { code: 'AE', tag: 'ARE', name: 'Emirados Árabes', region: 'Ásia' },
  { code: 'AU', tag: 'AUS', name: 'Austrália', region: 'Oceania' },
  { code: 'NZ', tag: 'NZL', name: 'Nova Zelândia', region: 'Oceania' },
  { code: 'ZA', tag: 'ZAF', name: 'África do Sul', region: 'África' },
  { code: 'MA', tag: 'MAR', name: 'Marrocos', region: 'África' },
  { code: 'AO', tag: 'AGO', name: 'Angola', region: 'África' },
] as const;

export const AUTO_QUALIFIED_COUNTRY_CODES = ['BR', 'MX'] as const;

export function isAutoQualifiedCountry(code: string): boolean {
  const upper = code.trim().toUpperCase();
  return (AUTO_QUALIFIED_COUNTRY_CODES as readonly string[]).includes(upper);
}

export const REGISTERABLE_COUNTRIES: readonly CountryOption[] = COUNTRIES.filter(
  (c) => !isAutoQualifiedCountry(c.code),
);

export function getCountryByCode(code: string): CountryOption | undefined {
  return COUNTRIES.find((c) => c.code === code.toUpperCase());
}

export type TeamStatus =
  | 'pendente'
  | 'confirmado'
  | 'em_analise'
  | 'confirmada'
  | 'cancelada';

export function isTeamConfirmed(status: TeamStatus): boolean {
  return status === 'confirmado' || status === 'confirmada';
}

export function isTeamPending(status: TeamStatus): boolean {
  return status === 'pendente' || status === 'em_analise';
}

export interface TeamRecord {
  docId?: string;
  countryCode: string;
  countryName: string;
  region: Region;
  teamTag: string;
  captainEmail?: string;
  captainGamertag: string;
  driverGamertags: string[];
  driverCount: number;
  status: TeamStatus;
  isPublic: boolean;
  ownerId: string;
  createdAtMs?: number | null;
  updatedAtMs?: number | null;
}
