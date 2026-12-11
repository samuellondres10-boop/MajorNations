import { useEffect, useState } from 'react';
import { Edit3, ShieldCheck, Trash2, X } from 'lucide-react';
import type { TeamRecord, TeamStatus } from '../data/countries';
import {
  getPrivateRoster,
  type PrivateRosterRecord,
} from '../lib/firebase';
import {
  formatTemplate,
  getLocalizedCountryName,
  getLocalizedRegionName,
} from '../i18n';
import { useI18n } from '../i18n/I18nContext';

interface TeamDetailModalProps {
  team: TeamRecord | null;
  currentUserId: string | null;
  isOrganizer: boolean;
  onClose: () => void;
  onEditTeam: (team: TeamRecord, roster: PrivateRosterRecord | null) => void;
  onUpdateStatus: (countryCode: string, status: TeamStatus) => Promise<void>;
  onDeleteTeam: (countryCode: string) => Promise<void>;
}

export function TeamDetailModal({
  team,
  currentUserId,
  isOrganizer,
  onClose,
  onEditTeam,
  onUpdateStatus,
  onDeleteTeam,
}: TeamDetailModalProps) {
  const { locale, t } = useI18n();
  const [privateRoster, setPrivateRoster] = useState<PrivateRosterRecord | null>(null);
  const [loadingPrivate, setLoadingPrivate] = useState(false);
  const [privateLoadFailed, setPrivateLoadFailed] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwner = Boolean(team && currentUserId && team.ownerId === currentUserId);
  const canViewPrivate = Boolean(team && (isOrganizer || isOwner));

  useEffect(() => {
    setPrivateRoster(null);
    setPrivateLoadFailed(false);
    setConfirmDelete(false);

    if (!team || !canViewPrivate) return;
    let active = true;
    setLoadingPrivate(true);

    getPrivateRoster(team.docId ?? team.countryCode)
      .then((res) => {
        if (active) setPrivateRoster(res);
      })
      .catch(() => {
        if (active) setPrivateLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoadingPrivate(false);
      });

    return () => {
      active = false;
    };
  }, [team, canViewPrivate]);

  useEffect(() => {
    if (!team) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [team, onClose]);

  if (!team) return null;

  const localizedCountry = getLocalizedCountryName(team.countryCode, locale);
  const localizedRegion = getLocalizedRegionName(team.region, locale);

  async function handleStatusChange(nextStatus: TeamStatus) {
    if (!team) return;
    setBusyAction(true);
    try {
      await onUpdateStatus(team.docId ?? team.countryCode, nextStatus);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleConfirmDelete() {
    if (!team) return;
    setBusyAction(true);
    try {
      await onDeleteTeam(team.docId ?? team.countryCode);
      onClose();
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#121215] border border-white/12 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] mb-2">
              <span className="font-mono text-[#E8CA6E] font-medium">{team.teamTag}</span>
              <span aria-hidden="true">·</span>
              <span>{localizedRegion}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F4F3EF]">{t.statusesDetailed[team.status]}</span>
            </div>
            <h2
              id="team-modal-title"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-wide text-[#F4F3EF]"
            >
              {formatTemplate(t.modal.teamTitle, { country: localizedCountry })}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.modal.closeAria}
            className="w-10 h-10 inline-flex items-center justify-center border border-white/12 text-[#A1A1AA] hover:text-[#F4F3EF] hover:border-[#D4AF37]/50 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-6 border-b border-white/8">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="font-display text-xl font-semibold text-[#F4F3EF]">
              {t.modal.rosterHeading}
            </h3>
            <span className="font-mono tabular-nums text-xs text-[#E8CA6E]">
              {formatTemplate(t.modal.driversOfSix, { count: team.driverCount })}
            </span>
          </div>

          {loadingPrivate ? (
            <p className="text-sm text-[#A1A1AA] py-4">{t.modal.loadingPrivate}</p>
          ) : privateRoster ? (
            <div className="divide-y divide-white/8">
              {privateRoster.drivers.map((driver, idx) => (
                <div
                  key={`${driver.gamertag}-${idx}`}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline"
                >
                  <div className="sm:col-span-5">
                    <p className="text-sm font-semibold text-[#F4F3EF]">
                      {driver.gamertag}
                    </p>
                    <p className="text-xs text-[#A1A1AA]">
                      {driver.realName} · {t.roles[driver.role] ?? driver.role}
                    </p>
                  </div>
                  <div className="sm:col-span-4 font-mono tabular-nums text-xs text-[#D4D4D8]">
                    {t.modal.whatsappPrefix} {driver.whatsapp}
                  </div>
                  <div className="sm:col-span-3 text-xs text-[#E8CA6E] truncate">
                    {driver.instagram}
                  </div>
                </div>
              ))}
              {privateRoster.captainEmail && (
                <div className="pt-4">
                  <p className="text-xs text-[#71717A] mb-1">
                    {t.modal.captainEmailLabel}
                  </p>
                  <p className="text-sm text-[#D4D4D8]">{privateRoster.captainEmail}</p>
                </div>
              )}
              {privateRoster.notes && (
                <div className="pt-4">
                  <p className="text-xs text-[#71717A] mb-1">
                    {t.modal.teamNotesLabel}
                  </p>
                  <p className="text-sm text-[#D4D4D8]">{privateRoster.notes}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-red-400">
              {privateLoadFailed ? t.modal.privateLoadError : t.modal.privateUnavailable}
            </p>
          )}
        </div>

        {(isOwner || isOrganizer) && (
          <div className="pt-6 flex flex-col gap-4">
            {isOrganizer && (
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/8">
                <div className="flex items-center gap-2 text-xs text-[#E8CA6E]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{t.modal.raceControlLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyAction || team.status === 'confirmado' || team.status === 'confirmada'}
                    onClick={() => handleStatusChange('confirmado')}
                    className="px-3.5 py-2 text-xs font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {t.modal.confirmTeamBtn}
                  </button>
                  <button
                    type="button"
                    disabled={busyAction || team.status === 'pendente' || team.status === 'em_analise'}
                    onClick={() => handleStatusChange('pendente')}
                    className="px-3.5 py-2 text-xs font-medium border border-white/15 text-[#F4F3EF] hover:border-[#D4AF37] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {t.modal.markPendingBtn}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    onEditTeam(team, privateRoster);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.modal.editRosterBtn}</span>
                </button>
              )}

              {!confirmDelete ? (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.modal.deleteBtn}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-300">
                    {t.modal.confirmDeletePrompt}
                  </span>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleConfirmDelete}
                    className="px-3 py-1.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                  >
                    {t.modal.confirmDeleteYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#F4F3EF] cursor-pointer"
                  >
                    {t.modal.confirmDeleteBack}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
