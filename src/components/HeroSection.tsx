import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface HeroSectionProps {
  onRegisterClick: () => void;
}

export function HeroSection({ onRegisterClick }: HeroSectionProps) {
  const { t } = useI18n();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section
      id="inicio"
      className="relative overflow-hidden bg-[#09090B] border-b border-white/8 scroll-mt-16"
    >
      {/* FR Legends cel-shaded Le Mans Dunlop Bridge backdrop */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/lemans_frl_hero_1796696082409.jpg"
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-45"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#161410] via-[#09090B] to-[#09090B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/80 via-[#09090B]/55 to-[#09090B]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/70 to-[#09090B]/35" />
      </div>

      <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-10 pb-12 lg:pt-20 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Primary editorial column */}
          <div className="lg:col-span-7 flex flex-col items-start order-2 lg:order-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#E8CA6E] font-medium mb-4 sm:mb-5">
              <span>Hyperone</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>FR Legends</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span>Circuit de la Sarthe, Le Mans</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="font-mono tabular-nums">{t.hero.countryYear}</span>
            </div>

            <h1
              className="font-display font-semibold tracking-tight text-[#F4F3EF] leading-[1.03] max-w-2xl mb-5 sm:mb-6"
              style={{
                fontSize: 'clamp(2.45rem, 4.8vw, 4.25rem)',
                textWrap: 'balance',
              }}
            >
              {t.hero.title.split(/(2027)/).map((part, index) =>
                part === '2027' ? (
                  <span key={index} className="text-[#D4AF37]">
                    {part}
                  </span>
                ) : (
                  <span key={index}>{part}</span>
                ),
              )}
            </h1>

            <p className="text-sm sm:text-lg text-[#D0CFC9] leading-relaxed max-w-xl mb-7 sm:mb-9">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-5 sm:gap-6">
              <button
                type="button"
                onClick={onRegisterClick}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CA6E]"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href="#daytona-2026"
                className="text-sm sm:text-base font-medium text-[#E4E4E7] hover:text-[#E8CA6E] border-b border-white/25 hover:border-[#D4AF37] pb-1 transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaSecondary}
              </a>
            </div>
          </div>

          {/* Official Event Logo — untouched, flush inside hairline obsidian-gold frame */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end order-1 lg:order-2">
            <div className="relative w-full max-w-[220px] sm:max-w-[300px] lg:max-w-[380px] bg-black border border-[#D4AF37]/30 overflow-hidden">
              <img
                src="/assets/aistudio/image_dfff52e0.png"
                alt={t.hero.logoAlt}
                referrerPolicy="no-referrer"
                className="w-full h-auto block object-contain"
              />
            </div>
          </div>
        </div>

        {/* Full-width FR Legends x Le Mans Race Specifications Strip (zero team count leaked) */}
        <div className="mt-12 lg:mt-16 pt-8 border-t border-white/12 grid grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-8">
          <div>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#E8CA6E]">
              03:00:00
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
              {t.hero.specDurationLabel}
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#F4F3EF]">
              6
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
              {t.hero.specDriversLabel}
            </p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold tracking-wide text-[#F4F3EF]">
              Le Mans
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
              {t.hero.specCircuitSub}
            </p>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-semibold tracking-wide text-[#F4F3EF]">
              FR Legends
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA]">
              {t.hero.specChampionshipSub}
            </p>
          </div>
        </div>
      </div>

      {/* Subtle FR Legends trackside gold/graphite racing kerb accent line */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full opacity-45"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, #D4AF37 0px, #D4AF37 28px, #18181C 28px, #18181C 56px)',
        }}
      />
    </section>
  );
}
