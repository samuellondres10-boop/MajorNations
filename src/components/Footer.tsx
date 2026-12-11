import { useI18n } from '../i18n/I18nContext';

interface FooterProps {
  isOrganizer: boolean;
  onOrganizerAreaClick: () => void;
  onSignOut: () => void;
}

export function Footer({
  isOrganizer,
  onOrganizerAreaClick,
  onSignOut,
}: FooterProps) {
  const { t } = useI18n();

  return (
    <footer className="bg-[#070709] border-t border-white/8 py-10">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src="/assets/aistudio/image_dfff52e0.png"
              alt="Hyperone Major Nations FR Legends"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain bg-black p-1 border border-white/10 shrink-0"
            />
            <div>
              <p className="font-display text-xl font-semibold tracking-wider text-[#F4F3EF]">
                Major Nations France 2027
              </p>
              <p className="text-xs text-[#71717A] mt-0.5">{t.footer.subtitle}</p>
            </div>
          </div>

          <nav
            aria-label={t.footer.navAriaLabel}
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#A1A1AA]"
          >
            <a href="#inicio" className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap">
              {t.footer.home}
            </a>
            <a href="#evento" className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap">
              {t.footer.event}
            </a>
            <a href="#requisitos" className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap">
              {t.footer.requirements}
            </a>
            <a href="#daytona-2026" className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap">
              {t.footer.daytona2026}
            </a>
            <a href="#inscricao" className="hover:text-[#E8CA6E] transition-colors whitespace-nowrap">
              {t.footer.registration}
            </a>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-white/6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <p className="text-[#52525B]">{t.footer.copyright}</p>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              data-testid="footer-organizer-area"
              onClick={onOrganizerAreaClick}
              className={`whitespace-nowrap transition-colors cursor-pointer ${
                isOrganizer
                  ? 'text-[#E8CA6E]/80 hover:text-[#E8CA6E] underline underline-offset-4 decoration-[#D4AF37]/40'
                  : 'text-[#52525B] hover:text-[#A1A1AA] underline underline-offset-4 decoration-white/10 hover:decoration-white/25'
              }`}
            >
              {t.footer.adminAccess}
            </button>
            {isOrganizer && (
              <button
                type="button"
                data-testid="footer-admin-signout"
                onClick={onSignOut}
                className="whitespace-nowrap text-[#52525B] hover:text-[#A1A1AA] transition-colors cursor-pointer"
              >
                {t.registration.signOutBtn}
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
