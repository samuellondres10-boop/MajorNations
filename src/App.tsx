import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type { TeamRecord, TeamStatus } from './data/countries';
import type { AdminFullRegistration } from './utils/adminExport';
import {
  auth,
  deleteNationalRegistration,
  isOrganizerUser,
  signInWithGoogle,
  signOutUser,
  subscribeAllRegistrationsForAdmin,
  updateTeamStatusAsOrganizer,
  type PrivateRosterRecord,
} from './lib/firebase';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { EventOverview } from './components/EventOverview';
import { Daytona2026Section } from './components/Daytona2026Section';
import { RegistrationSection } from './components/RegistrationSection';
import { TeamDetailModal } from './components/TeamDetailModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { Footer } from './components/Footer';
import {
  extractFirebaseErrorDetails,
  formatAuthCurrentUserDiagnostic,
  isPopupClosedByUserError,
  type FirebaseErrorDiagnostic,
} from './utils/firebaseError';

function MajorNationsApp() {
  const { t } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminRegistrations, setAdminRegistrations] = useState<AdminFullRegistration[]>([]);
  const [loadingAdminTeams, setLoadingAdminTeams] = useState(false);
  const [adminSyncError, setAdminSyncError] = useState<string | null>(null);
  const [adminLoginError, setAdminLoginError] = useState<FirebaseErrorDiagnostic | null>(null);
  const [restrictedNotice, setRestrictedNotice] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamRecord | null>(null);
  const [editingPayload, setEditingPayload] = useState<{
    team: TeamRecord;
    roster: PrivateRosterRecord | null;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!restrictedNotice) return;
    const timer = window.setTimeout(() => setRestrictedNotice(false), 6000);
    return () => window.clearTimeout(timer);
  }, [restrictedNotice]);

  const organizer = useMemo(() => isOrganizerUser(user), [user]);

  // Real-time Firestore listener — strictly mounted ONLY for verified samuellondres10@gmail.com
  useEffect(() => {
    if (!authReady || !user || !organizer) {
      setAdminRegistrations([]);
      setLoadingAdminTeams(false);
      setAdminSyncError(null);
      setAdminModalOpen(false);
      return;
    }

    setLoadingAdminTeams(true);
    setAdminSyncError(null);

    const unsubscribe = subscribeAllRegistrationsForAdmin(
      (entries) => {
        setAdminRegistrations(entries);
        setLoadingAdminTeams(false);
      },
      (err) => {
        setAdminSyncError(err instanceof Error ? err.message : String(err));
        setLoadingAdminTeams(false);
      },
    );

    return unsubscribe;
  }, [authReady, user, organizer]);

  const adminTakenCountryCodes = useMemo(
    () =>
      adminRegistrations
        .map((entry) => entry.team)
        .filter((t) => t.status !== 'cancelada')
        .map((t) => t.countryCode.toUpperCase()),
    [adminRegistrations],
  );

  const scrollToRegister = useCallback(() => {
    const el = document.getElementById('inscricao');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openAdminPanel = useCallback(() => {
    if (!organizer) return;
    setAdminModalOpen(true);
  }, [organizer]);

  async function handleOrganizerAreaClick() {
    setAdminLoginError(null);
    setRestrictedNotice(false);

    // If already signed in, either open the Admin Panel (if organizer) or sign out with restricted notice
    if (auth.currentUser) {
      if (isOrganizerUser(auth.currentUser)) {
        setAdminModalOpen(true);
      } else {
        await signOutUser();
        setRestrictedNotice(true);
      }
      return;
    }

    // Not signed in yet: trigger Google login via signInWithPopup
    try {
      const signedInUser = await signInWithGoogle();
      if (isOrganizerUser(signedInUser)) {
        setAdminModalOpen(true);
      } else {
        await signOutUser();
        setRestrictedNotice(true);
      }
    } catch (err) {
      const details = extractFirebaseErrorDetails(err);
      if (!isPopupClosedByUserError(details)) {
        setAdminLoginError(details);
      }
    }
  }

  async function handleAdminSignOut() {
    setAdminModalOpen(false);
    setSelectedTeam(null);
    setEditingPayload(null);
    await signOutUser();
  }

  async function handleUpdateStatus(teamId: string, status: TeamStatus) {
    await updateTeamStatusAsOrganizer(teamId, status);
    setSelectedTeam((prev) =>
      prev && (prev.docId ?? prev.countryCode) === teamId ? { ...prev, status } : prev,
    );
  }

  async function handleDeleteTeam(teamId: string) {
    await deleteNationalRegistration(teamId);
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F3EF] flex flex-col">
      <Navbar
        isOrganizer={organizer}
        adminTeamCount={adminRegistrations.length}
        onOpenAdminPanel={openAdminPanel}
        onNavigateToRegister={scrollToRegister}
      />

      <main className="flex-1">
        <HeroSection onRegisterClick={scrollToRegister} />

        <EventOverview />

        <Daytona2026Section />

        <RegistrationSection
          isOrganizer={organizer}
          adminTakenCountryCodes={adminTakenCountryCodes}
          editingPayload={editingPayload}
          onCancelEdit={() => setEditingPayload(null)}
        />
      </main>

      {restrictedNotice && (
        <div
          role="alert"
          data-testid="organizer-restricted-banner"
          className="fixed bottom-4 right-4 z-50 max-w-sm px-4 py-3.5 bg-[#121215] border border-[#D4AF37]/40 text-sm text-[#F4F3EF] shadow-2xl flex items-center justify-between gap-4"
        >
          <span>{t.footer.restrictedAccess}</span>
          <button
            type="button"
            onClick={() => setRestrictedNotice(false)}
            className="text-[#A1A1AA] hover:text-white cursor-pointer shrink-0"
            aria-label={t.adminPanel.closeAria}
          >
            ✕
          </button>
        </div>
      )}

      {adminLoginError && (
        <div
          role="alert"
          data-testid="admin-login-error-banner"
          className="fixed bottom-4 right-4 z-50 max-w-md p-4 bg-[#181012] border border-red-500/50 text-xs text-red-200 shadow-2xl space-y-1.5"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="font-semibold text-red-300">Google Auth Error</span>
            <button
              type="button"
              onClick={() => setAdminLoginError(null)}
              className="text-red-300 hover:text-white cursor-pointer"
              aria-label="Fechar alerta de autenticação"
            >
              ✕
            </button>
          </div>
          <p className="font-mono break-words">
            <span className="text-red-400">error.code:</span> {adminLoginError.code}
          </p>
          <p className="font-mono break-words">
            <span className="text-red-400">error.message:</span> {adminLoginError.message}
          </p>
          <p className="font-mono break-words">
            <span className="text-red-400">auth.currentUser:</span>{' '}
            {formatAuthCurrentUserDiagnostic(auth.currentUser)}
          </p>
        </div>
      )}

      <Footer
        isOrganizer={organizer}
        onOrganizerAreaClick={() => void handleOrganizerAreaClick()}
        onSignOut={() => void handleAdminSignOut()}
      />

      <AdminPanelModal
        isOpen={adminModalOpen}
        isOrganizer={organizer}
        organizerEmail={user?.email ?? null}
        registrations={adminRegistrations}
        loading={loadingAdminTeams}
        error={adminSyncError}
        onClose={() => setAdminModalOpen(false)}
        onSignOut={() => void handleAdminSignOut()}
        onUpdateStatus={handleUpdateStatus}
        onDeleteTeam={handleDeleteTeam}
      />

      <TeamDetailModal
        team={selectedTeam}
        currentUserId={user?.uid ?? null}
        isOrganizer={organizer}
        onClose={() => setSelectedTeam(null)}
        onEditTeam={(team, roster) => {
          setEditingPayload({ team, roster });
          scrollToRegister();
        }}
        onUpdateStatus={handleUpdateStatus}
        onDeleteTeam={handleDeleteTeam}
      />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ErrorBoundary>
        <MajorNationsApp />
      </ErrorBoundary>
    </I18nProvider>
  );
}
