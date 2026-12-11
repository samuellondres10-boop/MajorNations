import { useState } from 'react';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import {
  DAYTONA_2026_CHAMPION,
  DAYTONA_2026_PHOTOS,
  getNextGalleryIndex,
  getPrevGalleryIndex,
} from '../data/daytona2026';
import { formatTemplate } from '../i18n';
import { useI18n } from '../i18n/I18nContext';

export function Daytona2026Section() {
  const { t } = useI18n();
  const [activeIndex, setActiveIndex] = useState(0);
  const total = DAYTONA_2026_PHOTOS.length;
  const currentPhoto = DAYTONA_2026_PHOTOS[activeIndex];
  const currentPhotoCopy = t.daytona2026.photos[currentPhoto.id];

  function handlePrev() {
    setActiveIndex((prev) => getPrevGalleryIndex(prev, total));
  }

  function handleNext() {
    setActiveIndex((prev) => getNextGalleryIndex(prev, total));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  }

  return (
    <section
      id="daytona-2026"
      className="py-20 lg:py-24 bg-[#0C0C0F] border-b border-white/8 scroll-mt-16"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        {/* Section Header + Defending Champion Tribute */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-12">
          <div className="lg:col-span-6">
            <p className="text-xs sm:text-sm font-medium text-[#D4AF37] mb-2">
              {t.daytona2026.eyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#F4F3EF] leading-tight mb-4">
              {t.daytona2026.heading}
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
              {t.daytona2026.introPrefix}{' '}
              <strong className="text-[#F4F3EF] font-medium">
                {t.daytona2026.editionName}
              </strong>{' '}
              {t.daytona2026.introSuffix}
            </p>
          </div>

          {/* Brasil — Defending Champion Honor Card */}
          <div
            data-testid="champion-2026-card"
            className="lg:col-span-6 bg-[#121215] border border-[#D4AF37]/30 p-6 sm:p-7"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#E8CA6E] mb-2">
              <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.daytona2026.championBadge}</span>
            </div>

            <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-wide text-[#F4F3EF] mb-3">
              {t.daytona2026.championTeamHeading}
            </h3>

            <p className="text-xs sm:text-sm text-[#B8B7B2] leading-relaxed mb-5">
              {t.daytona2026.championSummary}
            </p>

            <div className="pt-4 border-t border-white/8 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8">
                <p className="text-[11px] text-[#71717A] mb-1">
                  {t.daytona2026.championDriversLabel}
                </p>
                <p className="text-sm font-medium text-[#F4F3EF] leading-relaxed">
                  {DAYTONA_2026_CHAMPION.drivers.join(' · ')}
                </p>
              </div>
              <div className="sm:col-span-4 sm:border-l sm:border-white/8 sm:pl-4">
                <p className="text-[11px] text-[#71717A] mb-1">
                  {t.daytona2026.strategistLabel}
                </p>
                <p className="text-sm font-semibold text-[#E8CA6E]">
                  {DAYTONA_2026_CHAMPION.strategist}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Unaltered Original Photos Interactive Carousel */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={t.daytona2026.carouselAriaLabel}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
        >
          {/* Main Photo Stage — ZERO alterations, filters, cropping, or overlays on original pixels */}
          <div className="bg-black border border-white/12 overflow-hidden">
            <img
              key={currentPhoto.id}
              data-testid="daytona-gallery-active-image"
              src={currentPhoto.src}
              alt={currentPhotoCopy?.alt ?? currentPhoto.alt}
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-[620px] object-contain block mx-auto"
            />
          </div>

          {/* Caption + Left/Right Arrow Controls Bar (outside the image so original photo is untouched) */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/8">
            <div className="min-w-0">
              <p
                data-testid="daytona-gallery-caption"
                className="text-sm sm:text-base font-medium text-[#F4F3EF]"
              >
                {currentPhotoCopy?.caption ?? currentPhoto.caption}
              </p>
              <p className="text-xs text-[#71717A] mt-0.5">
                {t.daytona2026.originalPhotoNote}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span
                data-testid="daytona-gallery-counter"
                className="font-mono tabular-nums text-xs sm:text-sm text-[#E8CA6E] mr-2"
              >
                {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>

              <button
                type="button"
                onClick={handlePrev}
                aria-label={t.daytona2026.prevPhotoAria}
                className="inline-flex items-center justify-center w-11 h-11 bg-[#121215] border border-white/15 text-[#F4F3EF] hover:border-[#D4AF37] hover:text-[#E8CA6E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label={t.daytona2026.nextPhotoAria}
                className="inline-flex items-center justify-center w-11 h-11 bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CA6E]"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Unaltered Thumbnail Strip */}
          <div className="mt-4 grid grid-cols-4 sm:grid-cols-8 gap-2.5">
            {DAYTONA_2026_PHOTOS.map((photo, idx) => {
              const isSelected = idx === activeIndex;
              const photoCopy = t.daytona2026.photos[photo.id];
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={formatTemplate(t.daytona2026.viewPhotoAria, {
                    index: idx + 1,
                    caption: photoCopy?.caption ?? photo.caption,
                  })}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`bg-black border overflow-hidden transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                    isSelected
                      ? 'border-[#D4AF37]'
                      : 'border-white/10 hover:border-white/35'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-contain block bg-black"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
