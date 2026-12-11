import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { SUPPORTED_LOCALES, type LocaleCode } from '../i18n';
import { useI18n } from '../i18n/I18nContext';

export function LanguageSwitcher() {
  const { locale, localeOption, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleSelect(code: LocaleCode) {
    setLocale(code);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="language-switcher-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.languageSwitcher.ariaLabel}: ${localeOption.nativeName}`}
        className="inline-flex items-center gap-2 h-10 px-3 bg-[#121215] border border-white/15 hover:border-[#D4AF37]/60 text-xs font-medium text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
      >
        <Globe className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
        <span className="font-mono tracking-wider text-[#F4F3EF]">
          {localeOption.shortLabel}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#A1A1AA] transition-transform ${
            open ? 'rotate-180 text-[#E8CA6E]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          data-testid="language-switcher-menu"
          aria-label={t.languageSwitcher.menuLabel}
          className="absolute right-0 mt-2 w-60 bg-[#0E0E11] border border-[#D4AF37]/30 shadow-2xl py-1.5 z-50"
        >
          <div className="px-3.5 py-1.5 border-b border-white/8 mb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#A1A1AA]">
              {t.languageSwitcher.label}
            </span>
            <span className="font-mono text-[10px] text-[#D4AF37]">
              {SUPPORTED_LOCALES.length}
            </span>
          </div>

          {SUPPORTED_LOCALES.map((opt) => {
            const isActive = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                data-testid={`lang-option-${opt.code}`}
                onClick={() => handleSelect(opt.code)}
                className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#D4AF37]/12 text-[#E8CA6E]'
                    : 'text-[#D4D4D8] hover:bg-white/5 hover:text-[#F4F3EF]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`font-mono text-[11px] w-6 shrink-0 ${
                      isActive ? 'text-[#E8CA6E] font-semibold' : 'text-[#D4AF37]/80'
                    }`}
                  >
                    {opt.shortLabel}
                  </span>
                  <span className="text-xs font-medium truncate">
                    {opt.nativeName}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[10px] text-[#71717A]">
                    {opt.regionHint}
                  </span>
                  {isActive && (
                    <Check
                      className="w-3.5 h-3.5 text-[#E8CA6E] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
