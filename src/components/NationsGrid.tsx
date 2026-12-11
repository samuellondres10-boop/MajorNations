import { useMemo, useState } from 'react';
import { ChevronRight, Lock, Search, X } from 'lucide-react';
import {
  REGIONS,
  type Region,
  type TeamRecord,
} from '../data/countries';
import {
  computeAdminGridStats,
  filterTeams,
} from '../utils/registrationValidation';
import {
  formatTemplate,
  getLocalizedCountryName,
  getLocalizedRegionName,
} from '../i18n';
import { useI18n } from '../i18n/I18nContext';

interface AdminTeamsPanelProps {
  teams: TeamRecord[];
  loading: boolean;
  onSelectTeam: (team: TeamRecord) => void;
}

export function NationsGrid({
  teams,
  loading,
  onSelectTeam,
}: AdminTeamsPanelProps) {
  const { locale, t } = useI18n();
  const [selectedRegion, setSelectedRegion] = useState<Region | 'Todas'>('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  const stats = useMemo(() => computeAdminGridStats(teams), [teams]);
  const filteredTeams = useMemo(
    () => filterTeams(teams, selectedRegion, searchQuery),
    [teams, selectedRegion, searchQuery],
  );

  const regionTabs: Array<Region | 'Todas'> = ['Todas', ...REGIONS];

  return (
    <section
      id="admin-selecoes"
      data-testid="admin-teams-panel"
      className="py-20 lg:py-24 bg-[#0C0C0F] border-b border-[#D4AF37]/25 scroll-mt-16"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        {/* Admin-Only Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#E8CA6E] mb-2">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.adminGrid.eyebrow}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#F4F3EF] leading-tight">
              {t.adminGrid.heading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#A1A1AA] font-mono tabular-nums">
            <span className="text-[#E8CA6E]">
              {formatTemplate(t.adminGrid.statRegistered, {
                count: stats.registeredNations,
              })}
            </span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>
              {formatTemplate(t.adminGrid.statConfirmed, {
                count: stats.confirmedNations,
              })}
            </span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span>
              {formatTemplate(t.adminGrid.statDrivers, {
                count: stats.totalDrivers,
              })}
            </span>
          </div>
        </div>

        {/* Filter Controls & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 mb-8 border-b border-white/8">
          <div
            role="tablist"
            aria-label={t.adminGrid.filterRegionAria}
            className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 bg-[#121215] p-1 border border-white/8"
          >
            {regionTabs.map((region) => {
              const active = selectedRegion === region;
              const label =
                region === 'Todas'
                  ? t.adminGrid.allRegions
                  : getLocalizedRegionName(region, locale);
              return (
                <button
                  key={region}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#D4AF37] text-[#09090B]'
                      : 'text-[#A1A1AA] hover:text-[#F4F3EF]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <label htmlFor="admin-grid-search" className="sr-only">
              {t.adminGrid.searchLabel}
            </label>
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="admin-grid-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.adminGrid.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#121215] border border-white/10 text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#D4AF37] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.adminGrid.clearSearchAria}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-[#F4F3EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Loading / Empty / Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 bg-[#121215] border border-white/8 animate-pulse p-6"
              />
            ))}
          </div>
        ) : filteredTeams.length === 0 ? (
          <div className="py-16 px-6 text-center bg-[#121215] border border-white/8">
            <p className="font-display text-2xl font-semibold text-[#F4F3EF] mb-2">
              {teams.length === 0
                ? t.adminGrid.emptyTitleNoTeams
                : t.adminGrid.emptyTitleFiltered}
            </p>
            <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
              {teams.length === 0
                ? t.adminGrid.emptyBodyNoTeams
                : t.adminGrid.emptyBodyFiltered}
            </p>
            {teams.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('Todas');
                  setSearchQuery('');
                }}
                className="mt-6 px-5 py-2.5 text-sm font-medium border border-white/15 text-[#F4F3EF] hover:border-[#D4AF37] transition-colors cursor-pointer"
              >
                {t.adminGrid.clearFiltersBtn}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTeams.map((team) => (
              <button
                key={team.countryCode}
                type="button"
                onClick={() => onSelectTeam(team)}
                className="group text-left bg-[#121215] border border-white/8 hover:border-[#D4AF37]/50 p-6 transition-colors flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA] mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[#E8CA6E] font-medium">
                        {team.teamTag}
                      </span>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="truncate">
                        {getLocalizedRegionName(team.region, locale)}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 font-medium ${
                        team.status === 'confirmada'
                          ? 'text-[#E8CA6E]'
                          : 'text-[#A1A1AA]'
                      }`}
                    >
                      {t.statuses[team.status]}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-3 mb-4">
                    <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-wide text-[#F4F3EF] group-hover:text-[#E8CA6E] transition-colors">
                      {getLocalizedCountryName(team.countryCode, locale)}
                    </h3>
                    <span className="font-mono tabular-nums text-xs text-[#A1A1AA] shrink-0">
                      {formatTemplate(t.adminGrid.driversOfSix, {
                        count: team.driverCount,
                      })}
                    </span>
                  </div>

                  <div className="pt-4 border-t border-white/8">
                    <p className="text-xs text-[#71717A] mb-2">
                      {t.adminGrid.driversGamertagsLabel}
                    </p>
                    <p className="text-sm text-[#D4D4D8] leading-relaxed">
                      {team.driverGamertags.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/6 flex items-center justify-between text-xs">
                  <span className="text-[#A1A1AA]">
                    {t.adminGrid.captainPrefix} {team.captainGamertag}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#D4AF37] font-medium group-hover:translate-x-0.5 transition-transform">
                    <span>{t.adminGrid.openFullSheet}</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
