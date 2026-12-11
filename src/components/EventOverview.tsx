import { useI18n } from '../i18n/I18nContext';
import { LeMans3DMap } from './LeMans3DMap';

export function EventOverview() {
  const { t } = useI18n();

  return (
    <section
      id="evento"
      className="py-20 lg:py-24 bg-[#09090B] border-b border-white/8 scroll-mt-16"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        {/* Asymmetric Le Mans + Interactive 3D Circuit Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch mb-16">
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#D4AF37] mb-3">
                {t.event.eyebrow}
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold tracking-tight text-[#F4F3EF] leading-[1.06] mb-5"
                style={{ textWrap: 'balance' }}
              >
                {t.event.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
                {t.event.description}
              </p>
            </div>

            {/* Key Event Metadata */}
            <div className="mt-8 pt-6 border-t border-white/8 grid grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <p className="text-xs text-[#71717A] mb-1">{t.event.metaHostLabel}</p>
                <p className="text-sm font-medium text-[#F4F3EF]">{t.event.metaHostValue}</p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] mb-1">{t.event.metaDurationLabel}</p>
                <p className="text-sm font-mono tabular-nums font-medium text-[#E8CA6E]">
                  {t.event.metaDurationValue}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] mb-1">{t.event.metaRosterLabel}</p>
                <p className="text-sm font-medium text-[#F4F3EF]">{t.event.metaRosterValue}</p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] mb-1">{t.event.metaCredentialLabel}</p>
                <p className="text-sm font-medium text-[#F4F3EF]">WhatsApp · Instagram</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <LeMans3DMap />
          </div>
        </div>

        {/* Requisitos Section */}
        <div
          id="requisitos"
          className="pt-12 border-t border-white/8 scroll-mt-20"
        >
          <div className="mb-10">
            <p className="text-xs sm:text-sm font-medium text-[#D4AF37] mb-2">
              {t.event.requirementsEyebrow}
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3EF]">
              {t.event.requirementsHeading}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
            {t.event.requirements.map((item) => (
              <article key={item.index} className="flex flex-col">
                <div className="flex items-baseline gap-3 mb-2.5">
                  <span className="font-mono tabular-nums text-sm text-[#D4AF37]">
                    {item.index}
                  </span>
                  <h4 className="font-display text-2xl font-semibold tracking-wide text-[#F4F3EF]">
                    {item.title}
                  </h4>
                </div>
                <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
