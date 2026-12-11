import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Download,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  isTeamConfirmed,
  isTeamPending,
  REGIONS,
  type Region,
  type TeamStatus,
} from '../data/countries';
import {
  buildRegistrationsCsv,
  filterAdminRegistrations,
  formatSubmissionDate,
  formatTeamClipboardText,
  type AdminFormatOptions,
  type AdminFullRegistration,
} from '../utils/adminExport';
import {
  buildOfficialConfirmationEmailParams,
  resolveCaptainEmail,
  sendOfficialConfirmationEmail,
} from '../utils/emailConfirmation';
import {
  formatTemplate,
  getLocalizedCountryName,
  getLocalizedRegionName,
} from '../i18n';
import { useI18n } from '../i18n/I18nContext';

interface AdminPanelModalProps {
  isOpen: boolean;
  isOrganizer: boolean;
  organizerEmail: string | null;
  registrations: AdminFullRegistration[];
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSignOut: () => void;
  onUpdateStatus: (teamId: string, status: TeamStatus) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function AdminPanelModal({
  isOpen,
  isOrganizer,
  organizerEmail,
  registrations,
  loading,
  error,
  onClose,
  onSignOut,
  onUpdateStatus,
  onDeleteTeam,
}: AdminPanelModalProps) {
  const { locale, t } = useI18n();
  const [selectedRegion, setSelectedRegion] = useState<Region | 'Todas'>('Todas');
  const [selectedStatus, setSelectedStatus] = useState<TeamStatus | 'todos'>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [csvExported, setCsvExported] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !isOrganizer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, isOrganizer, onClose]);

  const formatOptions: AdminFormatOptions = useMemo(
    () => ({
      locale,
      getCountryName: (code) => getLocalizedCountryName(code, locale),
      getRegionName: (region) => getLocalizedRegionName(region, locale),
      getStatusLabel: (status) => t.statuses[status] ?? status,
      getRoleLabel: (role) => t.roles[role],
      labels: {
        country: t.adminPanel.countryLabel,
        countryCode: t.adminPanel.countryCodeLabel,
        tag: t.adminPanel.tagLabel,
        region: t.adminPanel.regionLabel,
        status: t.adminPanel.statusLabel,
        submittedAt: t.adminPanel.submittedAtLabel,
        captainEmail: t.adminPanel.captainEmailLabel,
        notes: t.adminPanel.notesLabel,
        noNotes: t.adminPanel.noNotes,
        notAvailable: t.adminPanel.submittedRecentFallback,
        driversHeading: t.adminPanel.driversHeadingClipboard,
        driverColPrefix: t.adminPanel.driverColPrefix,
        gamertag: t.adminPanel.colGamertag,
        realName: t.adminPanel.colRealName,
        whatsapp: t.adminPanel.colWhatsapp,
        instagram: t.adminPanel.colInstagram,
      },
    }),
    [locale, t],
  );

  const stats = useMemo(() => {
    const active = registrations.filter((r) => r.team.status !== 'cancelada');
    const confirmed = active.filter((r) => isTeamConfirmed(r.team.status)).length;
    const pending = active.filter((r) => isTeamPending(r.team.status)).length;
    const totalDrivers = active.reduce((sum, r) => sum + r.team.driverCount, 0);
    return {
      total: registrations.length,
      confirmed,
      pending,
      totalDrivers,
    };
  }, [registrations]);

  const filteredRegistrations = useMemo(
    () =>
      filterAdminRegistrations(
        registrations,
        selectedRegion,
        selectedStatus,
        searchQuery,
        (code) => getLocalizedCountryName(code, locale),
      ),
    [registrations, selectedRegion, selectedStatus, searchQuery, locale],
  );

  // Strict exclusive gate — never renders for non-organizer accounts
  if (!isOpen || !isOrganizer) return null;

  const regionTabs: Array<Region | 'Todas'> = ['Todas', ...REGIONS];
  const statusOptions: Array<{ value: TeamStatus | 'todos'; label: string }> = [
    { value: 'todos', label: t.adminPanel.allStatuses },
    { value: 'pendente', label: t.statuses.pendente },
    { value: 'confirmado', label: t.statuses.confirmado },
    { value: 'cancelada', label: t.statuses.cancelada },
  ];

  async function handleCopyTeam(entry: AdminFullRegistration) {
    const recordId = entry.team.docId ?? entry.team.countryCode;
    const text = formatTeamClipboardText(entry, formatOptions);
    const copied = await copyTextToClipboard(text);
    if (copied) {
      setCopiedCode(recordId);
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === recordId ? null : prev));
      }, 2500);
    }
  }

  function handleExportCsv() {
    if (registrations.length === 0) return;
    const csvContent = buildRegistrationsCsv(registrations, formatOptions);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `major-nations-france-2027-inscricoes-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setCsvExported(true);
    window.setTimeout(() => setCsvExported(false), 2600);
  }

  async function handleConfirmAndSendEmail(entry: AdminFullRegistration) {
    const recordId = entry.team.docId ?? entry.team.countryCode;
    const countryName = getLocalizedCountryName(entry.team.countryCode, locale);
    const params = buildOfficialConfirmationEmailParams(entry, countryName);

    setActionFeedback(null);

    if (!params.to_email) {
      setActionFeedback({
        type: 'error',
        message: t.adminPanel.missingCaptainEmailError,
      });
      return;
    }

    setSendingEmailId(recordId);
    setBusyCode(recordId);
    try {
      // 1. Send official confirmation email via EmailJS first
      await sendOfficialConfirmationEmail(params);

      // 2. Only on EmailJS success, update Firestore document status to 'confirmado'
      await onUpdateStatus(recordId, 'confirmado');

      setActionFeedback({
        type: 'success',
        message: formatTemplate(t.adminPanel.confirmEmailSuccess, {
          country: countryName,
          email: params.to_email,
        }),
      });
    } catch {
      // Do NOT alter status when EmailJS fails; show friendly error alert
      setActionFeedback({
        type: 'error',
        message: formatTemplate(t.adminPanel.confirmEmailError, {
          country: countryName,
        }),
      });
    } finally {
      setSendingEmailId(null);
      setBusyCode(null);
    }
  }

  async function handleStatusChange(recordId: string, status: TeamStatus) {
    setBusyCode(recordId);
    setActionFeedback(null);
    try {
      await onUpdateStatus(recordId, status);
    } finally {
      setBusyCode(null);
    }
  }

  async function handleDelete(recordId: string) {
    setBusyCode(recordId);
    setActionFeedback(null);
    try {
      await onDeleteTeam(recordId);
      setConfirmDeleteCode(null);
    } finally {
      setBusyCode(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-org-panel-title"
      data-testid="admin-org-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4 lg:p-6"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-[92vh] sm:max-w-6xl bg-[#0B0B0E] border-0 sm:border sm:border-[#D4AF37]/30 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Header */}
        <div className="shrink-0 px-5 sm:px-7 py-5 bg-[#0E0E12] border-b border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#E8CA6E] mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.adminPanel.eyebrow}</span>
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono">
                  <span className="w-1.5 h-1.5 bg-emerald-400 animate-pulse" aria-hidden="true" />
                  {t.adminPanel.liveTag}
                </span>
                {organizerEmail && (
                  <>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span className="font-mono text-[#A1A1AA] truncate">{organizerEmail}</span>
                  </>
                )}
              </div>
              <h2
                id="admin-org-panel-title"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-wide text-[#F4F3EF]"
              >
                {t.adminPanel.heading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-testid="admin-export-csv"
                disabled={registrations.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CA6E]"
              >
                {csvExported ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {csvExported ? t.adminPanel.exportedCsvToast : t.adminPanel.exportCsvBtn}
                </span>
              </button>

              <button
                type="button"
                data-testid="admin-signout-btn"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium border border-white/12 text-[#A1A1AA] hover:text-[#F4F3EF] hover:border-[#D4AF37]/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{t.registration.signOutBtn}</span>
              </button>

              <button
                type="button"
                data-testid="admin-close-modal"
                onClick={onClose}
                aria-label={t.adminPanel.closeAria}
                className="inline-flex items-center justify-center w-10 h-10 border border-white/12 text-[#A1A1AA] hover:text-[#F4F3EF] hover:border-[#D4AF37]/50 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Live Telemetry Summary Strip */}
          <div className="mt-4 pt-4 border-t border-white/8 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm font-mono tabular-nums text-[#A1A1AA]">
            <span className="text-[#E8CA6E]">
              {formatTemplate(t.adminPanel.statTotalTeams, { count: stats.total })}
            </span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-emerald-400">
              {formatTemplate(t.adminPanel.statConfirmed, { count: stats.confirmed })}
            </span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span className="text-amber-300">
              {formatTemplate(t.adminPanel.statPending, { count: stats.pending })}
            </span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span>
              {formatTemplate(t.adminPanel.statDrivers, { count: stats.totalDrivers })}
            </span>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="shrink-0 px-5 sm:px-7 py-4 bg-[#09090B] border-b border-white/8 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={t.adminGrid.filterRegionAria}
            className="flex items-center gap-1 overflow-x-auto bg-[#121215] p-1 border border-white/8"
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
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <select
              aria-label={t.adminPanel.statusLabel}
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as TeamStatus | 'todos')}
              className="px-3 py-2 text-xs sm:text-sm bg-[#121215] border border-white/10 text-[#F4F3EF] focus:outline-none focus:border-[#D4AF37]"
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <label htmlFor="admin-panel-search" className="sr-only">
                {t.adminGrid.searchLabel}
              </label>
              <Search
                className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-panel-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.adminPanel.searchPlaceholder}
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#121215] border border-white/10 text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#D4AF37]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.adminGrid.clearSearchAria}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-[#F4F3EF] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Real-Time Registrations Feed */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {actionFeedback && (
            <div
              role={actionFeedback.type === 'error' ? 'alert' : 'status'}
              data-testid={`admin-email-feedback-${actionFeedback.type}`}
              className={`p-4 border flex items-start justify-between gap-4 text-sm ${
                actionFeedback.type === 'success'
                  ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                  : 'bg-red-950/35 border-red-500/45 text-red-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {actionFeedback.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{actionFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                aria-label={t.adminPanel.closeAria}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-4 border border-red-500/35 bg-red-950/20 text-sm text-red-200"
            >
              {t.adminPanel.loadError}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-64 bg-[#121215] border border-white/8 animate-pulse"
                />
              ))}
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="py-16 px-6 text-center bg-[#121215] border border-white/8">
              <p className="font-display text-2xl font-semibold text-[#F4F3EF] mb-2">
                {registrations.length === 0
                  ? t.adminPanel.emptyTitle
                  : t.adminPanel.emptyFilteredTitle}
              </p>
              <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                {registrations.length === 0
                  ? t.adminPanel.emptyBody
                  : t.adminPanel.emptyFilteredBody}
              </p>
              {registrations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegion('Todas');
                    setSelectedStatus('todos');
                    setSearchQuery('');
                  }}
                  className="mt-5 px-4 py-2 text-xs sm:text-sm font-medium border border-white/15 text-[#F4F3EF] hover:border-[#D4AF37] transition-colors cursor-pointer"
                >
                  {t.adminPanel.clearFiltersBtn}
                </button>
              )}
            </div>
          ) : (
            filteredRegistrations.map((entry) => {
              const { team, roster, rosterLoading } = entry;
              const code = team.countryCode;
              const recordId = team.docId ?? code;
              const captainEmail = resolveCaptainEmail(entry);
              const isConfirmed = isTeamConfirmed(team.status);
              const isPending = isTeamPending(team.status);
              const isCopied = copiedCode === recordId;
              const isSendingEmail = sendingEmailId === recordId;
              const isBusy = busyCode === recordId || isSendingEmail;
              const submittedAt = formatSubmissionDate(
                team.createdAtMs ?? roster?.createdAtMs,
                locale,
                t.adminPanel.submittedRecentFallback,
              );

              const statusBadgeLabel = isConfirmed
                ? t.statuses.confirmado
                : isPending
                  ? t.statuses.pendente
                  : t.statuses.cancelada;

              const statusBadgeClasses = isConfirmed
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                : isPending
                  ? 'bg-amber-500/15 border-amber-400/45 text-amber-300'
                  : 'bg-red-500/15 border-red-400/45 text-red-300';

              return (
                <article
                  key={recordId}
                  data-testid={`admin-team-card-${code}`}
                  className="bg-[#121215] border border-white/10 hover:border-[#D4AF37]/40 transition-colors"
                >
                  {/* Card Top Bar */}
                  <div className="px-5 py-4 bg-[#16161B] border-b border-white/8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs mb-1.5">
                        <span
                          data-testid={`admin-status-badge-${code}`}
                          className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider border ${statusBadgeClasses}`}
                        >
                          {statusBadgeLabel}
                        </span>
                        <span className="font-mono font-semibold text-[#E8CA6E]">
                          {team.teamTag}
                        </span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span className="font-mono text-[#A1A1AA]">{code}</span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span className="text-[#A1A1AA]">
                          {getLocalizedRegionName(team.region, locale)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-wide text-[#F4F3EF]">
                          {getLocalizedCountryName(code, locale)}
                        </h3>
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] font-mono tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#D4AF37]/80" aria-hidden="true" />
                          <span>
                            {t.adminPanel.submittedAtLabel}: {submittedAt}
                          </span>
                        </span>
                        <span
                          data-testid={`admin-captain-email-${code}`}
                          className="inline-flex items-center gap-1.5 text-xs text-[#D4D4D8] font-mono break-all"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#D4AF37]/80 shrink-0" aria-hidden="true" />
                          <span>{captainEmail || '—'}</span>
                        </span>
                      </div>
                    </div>

                    {/* Card Controls: Confirm & Send Email + Copy + Delete */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isPending ? (
                        <button
                          type="button"
                          data-testid={`confirm-send-email-${code}`}
                          disabled={isBusy}
                          onClick={() => void handleConfirmAndSendEmail(entry)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-55 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          {isSendingEmail ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {isSendingEmail
                              ? t.adminPanel.sendingEmailBtn
                              : t.adminPanel.confirmSendEmailBtn}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(recordId, 'pendente')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-white/15 text-[#A1A1AA] hover:text-[#F4F3EF] disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <span>{t.adminPanel.markPendingBtn}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid={`copy-team-data-${code}`}
                        onClick={() => void handleCopyTeam(entry)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : 'bg-[#D4AF37]/12 border-[#D4AF37]/45 text-[#E8CA6E] hover:bg-[#D4AF37] hover:text-[#09090B]'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isCopied ? t.adminPanel.copiedTeamBtn : t.adminPanel.copyTeamBtn}
                        </span>
                      </button>

                      {confirmDeleteCode === recordId ? (
                        <div className="inline-flex items-center gap-1.5 border border-red-500/40 bg-red-950/30 px-2.5 py-1.5 text-xs">
                          <span className="text-red-200">{t.adminPanel.confirmDeletePrompt}</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(recordId)}
                            className="px-2 py-0.5 bg-red-600 text-white font-semibold hover:bg-red-500 cursor-pointer"
                          >
                            {t.adminPanel.confirmDeleteYes}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCode(null)}
                            className="px-1.5 py-0.5 text-[#A1A1AA] hover:text-white cursor-pointer"
                          >
                            {t.adminPanel.confirmDeleteCancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteCode(recordId)}
                          aria-label={`${t.adminPanel.deleteBtn} ${getLocalizedCountryName(code, locale)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-red-400 border border-red-500/25 hover:bg-red-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">{t.adminPanel.deleteBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Full 6-Driver Roster Table */}
                  <div className="p-5">
                    {rosterLoading ? (
                      <div className="space-y-2 py-2">
                        {[1, 2, 3, 4, 5, 6].map((slot) => (
                          <div
                            key={slot}
                            className="h-9 bg-white/5 animate-pulse"
                          />
                        ))}
                        <p className="text-xs text-[#A1A1AA] pt-1">
                          {t.adminPanel.loadingRoster}
                        </p>
                      </div>
                    ) : roster && roster.drivers.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#71717A] font-mono">
                              <th className="py-2 pr-3 font-medium">{t.adminPanel.colSlot}</th>
                              <th className="py-2 pr-3 font-medium">{t.adminPanel.colRole}</th>
                              <th className="py-2 pr-4 font-medium">{t.adminPanel.colGamertag}</th>
                              <th className="py-2 pr-4 font-medium">{t.adminPanel.colRealName}</th>
                              <th className="py-2 pr-4 font-medium">{t.adminPanel.colWhatsapp}</th>
                              <th className="py-2 font-medium">{t.adminPanel.colInstagram}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/6">
                            {roster.drivers.map((driver, idx) => (
                              <tr key={`${recordId}-${driver.gamertag}-${idx}`} className="hover:bg-white/[0.02]">
                                <td className="py-2.5 pr-3 font-mono text-[#E8CA6E] tabular-nums whitespace-nowrap">
                                  {String(idx + 1).padStart(2, '0')}
                                </td>
                                <td className="py-2.5 pr-3 text-xs text-[#A1A1AA] whitespace-nowrap">
                                  {t.roles[driver.role]}
                                </td>
                                <td className="py-2.5 pr-4 font-semibold text-[#F4F3EF] whitespace-nowrap">
                                  {driver.gamertag}
                                </td>
                                <td className="py-2.5 pr-4 text-[#D4D4D8] whitespace-nowrap">
                                  {driver.realName}
                                </td>
                                <td className="py-2.5 pr-4 font-mono text-xs text-[#D4D4D8] whitespace-nowrap">
                                  {driver.whatsapp}
                                </td>
                                <td className="py-2.5 font-mono text-xs text-[#E8CA6E] whitespace-nowrap">
                                  {driver.instagram}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="py-3 text-xs text-[#A1A1AA]">
                        <p className="mb-2">{t.adminPanel.rosterUnavailable}</p>
                        <p className="font-mono text-[#D4D4D8]">
                          {team.driverGamertags.join(' · ')}
                        </p>
                      </div>
                    )}

                    {/* Notes & Captain Email Footer */}
                    <div className="mt-4 pt-4 border-t border-white/8 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                      <div className="md:col-span-8">
                        <span className="text-[#71717A] uppercase tracking-wider font-mono block mb-1">
                          {t.adminPanel.notesLabel}
                        </span>
                        <p className="text-[#D4D4D8] leading-relaxed">
                          {roster?.notes?.trim() ? roster.notes : t.adminPanel.noNotes}
                        </p>
                      </div>
                      <div className="md:col-span-4 md:text-right">
                        <span className="text-[#71717A] uppercase tracking-wider font-mono block mb-1">
                          {t.adminPanel.captainEmailLabel}
                        </span>
                        <p className="font-mono text-[#E8CA6E] break-all">
                          {captainEmail || '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
