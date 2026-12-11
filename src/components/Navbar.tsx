import { useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { LanguageSwitcher } from './LanguageSwitcher';

interface NavbarProps {
  isOrganizer: boolean;
  adminTeamCount: number;
  onOpenAdminPanel: () => void;
  onNavigateToRegister: () => void;
}

export function Navbar({
  isOrganizer,
  adminTeamCount,
  onOpenAdminPanel,
  onNavigateToRegister,
}: NavbarProps) {
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '#evento', label: t.nav.event },
    { href: '#requisitos', label: t.nav.requirements },
    { href: '#daytona-2026', label: t.nav.daytona2026 },
    { href: '#inscricao', label: t.nav.registration },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#09090B]/92 backdrop-blur-md border-b border-white/8">
      <div className="max-w-6xl mx-auto h-full px-5 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#inicio"
          className="font-display text-xl sm:text-2xl font-semibold tracking-wider text-[#F4F3EF] hover:text-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
        >
          Major Nations
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label={t.nav.mainAriaLabel}
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#A1A1AA]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="py-1 border-b border-transparent hover:border-[#D4AF37]/70 hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Exclusive Admin Trigger (organizer only) + Primary CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isOrganizer && (
            <button
              type="button"
              data-testid="navbar-admin-panel-btn"
              onClick={onOpenAdminPanel}
              className="hidden md:inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-semibold border border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#E8CA6E] hover:bg-[#D4AF37]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.adminPanel}</span>
              <span className="font-mono tabular-nums text-[11px] text-[#D4AF37]">
                ({adminTeamCount})
              </span>
            </button>
          )}

          <LanguageSwitcher />

          <button
            type="button"
            onClick={onNavigateToRegister}
            className="hidden sm:inline-flex items-center justify-center h-10 px-4 lg:px-5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CA6E]"
          >
            {t.nav.ctaRegister}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.closeMenuAria : t.nav.openMenuAria}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#F4F3EF] border border-white/12 hover:border-[#D4AF37]/50 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0E0E11] border-b border-white/10 px-6 py-5">
          <nav aria-label={t.nav.mobileAriaLabel} className="flex flex-col gap-4">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-base font-medium text-[#D4D4D8] hover:text-[#E8CA6E] py-1 transition-colors"
              >
                {item.label}
              </a>
            ))}

            {isOrganizer && (
              <button
                type="button"
                data-testid="mobile-admin-panel-btn"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAdminPanel();
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold border border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#E8CA6E] hover:bg-[#D4AF37]/20 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>
                  {t.nav.adminPanel} ({adminTeamCount})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateToRegister();
              }}
              className="mt-2 w-full py-3 px-4 text-sm font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] transition-colors cursor-pointer"
            >
              {t.nav.ctaRegister}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
