import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import {
  REGISTERABLE_COUNTRIES,
  getCountryByCode,
  isAutoQualifiedCountry,
  type TeamRecord,
} from '../data/countries';
import {
  MAX_DRIVERS,
  MAX_EMAIL_LENGTH,
  MAX_GAMERTAG_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_REAL_NAME_LENGTH,
  REQUIRED_DRIVERS,
  buildRegistrationPayloads,
  createEmptyDriver,
  createInitialDrivers,
  isValidEmail,
  isValidInstagram,
  isValidWhatsapp,
  normalizeTeamTag,
  validateTeamRegistration,
  type DriverInput,
  type RegistrationFormInput,
  type RegistrationValidationResult,
} from '../utils/registrationValidation';
import {
  auth,
  submitNationalRegistration,
  type PrivateRosterRecord,
} from '../lib/firebase';
import {
  formatTemplate,
  getLocalizedCountryName,
  getLocalizedRegionName,
} from '../i18n';
import { useI18n } from '../i18n/I18nContext';
import {
  extractFirebaseErrorDetails,
  formatAuthCurrentUserDiagnostic,
  type FirebaseErrorDiagnostic,
} from '../utils/firebaseError';

const DRAFT_STORAGE_KEY = 'major_nations_france_2027_draft';

interface RegistrationSectionProps {
  isOrganizer: boolean;
  adminTakenCountryCodes: string[];
  editingPayload: {
    team: TeamRecord;
    roster: PrivateRosterRecord | null;
  } | null;
  onCancelEdit: () => void;
}

function loadDraftFromStorage(): RegistrationFormInput | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RegistrationFormInput>;
    if (!parsed || !Array.isArray(parsed.drivers)) return null;
    const drivers: DriverInput[] = parsed.drivers
      .slice(0, MAX_DRIVERS)
      .map((d, idx) => ({
        id: typeof d?.id === 'string' && d.id ? d.id : `driver-${idx + 1}`,
        gamertag: typeof d?.gamertag === 'string' ? d.gamertag : '',
        realName: typeof d?.realName === 'string' ? d.realName : '',
        whatsapp: typeof d?.whatsapp === 'string' ? d.whatsapp : '',
        instagram: typeof d?.instagram === 'string' ? d.instagram : '',
        role: idx === 0 ? 'capitao' : d?.role === 'reserva' ? 'reserva' : 'titular',
      }));
    while (drivers.length < REQUIRED_DRIVERS) {
      drivers.push(createEmptyDriver(drivers.length));
    }
    const rawCountryCode =
      typeof parsed.countryCode === 'string' ? parsed.countryCode : '';
    const isStaleAutoQualified = isAutoQualifiedCountry(rawCountryCode);
    return {
      countryCode: isStaleAutoQualified ? '' : rawCountryCode,
      teamTag: isStaleAutoQualified
        ? ''
        : typeof parsed.teamTag === 'string'
          ? parsed.teamTag
          : '',
      captainEmail: typeof parsed.captainEmail === 'string' ? parsed.captainEmail : '',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      drivers,
    };
  } catch {
    return null;
  }
}

export function RegistrationSection({
  isOrganizer,
  adminTakenCountryCodes,
  editingPayload,
  onCancelEdit,
}: RegistrationSectionProps) {
  const { locale, t } = useI18n();
  const [form, setForm] = useState<RegistrationFormInput>(() => {
    return (
      loadDraftFromStorage() ?? {
        countryCode: '',
        teamTag: '',
        captainEmail: '',
        notes: '',
        drivers: createInitialDrivers(),
      }
    );
  });

  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitErrorKey, setSubmitErrorKey] = useState<'permission' | 'generic' | null>(null);
  const [submitErrorDetail, setSubmitErrorDetail] = useState<FirebaseErrorDiagnostic | null>(
    null,
  );
  const [receipt, setReceipt] = useState<{
    countryCode: string;
    teamTag: string;
    driverCount: number;
    isUpdate: boolean;
  } | null>(null);

  const isEditing = Boolean(editingPayload);
  const editingCountryCode = editingPayload?.team.countryCode ?? null;
  const authCurrentUserLabel = formatAuthCurrentUserDiagnostic(auth.currentUser);

  useEffect(() => {
    if (!editingPayload) return;
    const { team, roster } = editingPayload;
    const mappedDrivers: DriverInput[] =
      roster && roster.drivers.length > 0
        ? roster.drivers.slice(0, MAX_DRIVERS).map((d, idx) => ({
            id: `edit-driver-${idx + 1}`,
            gamertag: d.gamertag,
            realName: d.realName,
            whatsapp: d.whatsapp,
            instagram: d.instagram,
            role: idx === 0 ? 'capitao' : d.role,
          }))
        : team.driverGamertags.slice(0, MAX_DRIVERS).map((g, idx) => ({
            id: `edit-driver-${idx + 1}`,
            gamertag: g,
            realName: '',
            whatsapp: '',
            instagram: '',
            role: idx === 0 ? 'capitao' : 'titular',
          }));

    while (mappedDrivers.length < REQUIRED_DRIVERS) {
      mappedDrivers.push(createEmptyDriver(mappedDrivers.length));
    }

    setForm({
      countryCode: team.countryCode,
      teamTag: team.teamTag,
      captainEmail: team.captainEmail || roster?.captainEmail || '',
      notes: roster?.notes ?? '',
      drivers: mappedDrivers,
    });
    setHasAttemptedSubmit(false);
    setSubmitErrorKey(null);
    setSubmitErrorDetail(null);
    setReceipt(null);
  }, [editingPayload]);

  useEffect(() => {
    if (isEditing) return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage quota errors
    }
  }, [form, isEditing]);

  // Never leak taken countries to non-admin visitors
  const takenCodesForValidation = isOrganizer ? adminTakenCountryCodes : [];

  const validation: RegistrationValidationResult = useMemo(
    () =>
      validateTeamRegistration(
        form,
        takenCodesForValidation,
        editingCountryCode,
        t.validation,
        (code) => getLocalizedCountryName(code, locale),
      ),
    [form, takenCodesForValidation, editingCountryCode, t.validation, locale],
  );

  const selectedCountry = useMemo(
    () => getCountryByCode(form.countryCode),
    [form.countryCode],
  );

  const selectedCountryName = selectedCountry
    ? getLocalizedCountryName(selectedCountry.code, locale)
    : '';

  const captainEmailValid = useMemo(
    () => isValidEmail(form.captainEmail),
    [form.captainEmail],
  );

  const completedDriversCount = useMemo(() => {
    return form.drivers.filter(
      (d) =>
        d.gamertag.trim().length >= 2 &&
        d.realName.trim().length >= 3 &&
        isValidWhatsapp(d.whatsapp) &&
        isValidInstagram(d.instagram),
    ).length;
  }, [form.drivers]);

  const submitError =
    submitErrorKey === 'permission'
      ? t.registration.errorPermission
      : submitErrorKey === 'generic'
        ? t.registration.errorGenericSave
        : null;

  function handleCountryChange(code: string) {
    const country = getCountryByCode(code);
    setForm((prev) => ({
      ...prev,
      countryCode: code,
      teamTag: country ? country.tag : prev.teamTag,
    }));
    setSubmitErrorKey(null);
    setSubmitErrorDetail(null);
    setReceipt(null);
  }

  function handleDriverChange(
    id: string,
    field: keyof Omit<DriverInput, 'id'>,
    value: string,
  ) {
    setForm((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.id === id ? { ...d, [field]: value } : d,
      ),
    }));
    setSubmitErrorKey(null);
    setSubmitErrorDetail(null);
  }

  function handleResetForm() {
    setForm({
      countryCode: '',
      teamTag: '',
      captainEmail: '',
      notes: '',
      drivers: createInitialDrivers(),
    });
    setHasAttemptedSubmit(false);
    setSubmitErrorKey(null);
    setSubmitErrorDetail(null);
    setReceipt(null);
    if (isEditing) onCancelEdit();
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setHasAttemptedSubmit(true);
    setSubmitErrorKey(null);
    setSubmitErrorDetail(null);
    setReceipt(null);

    if (!validation.valid) {
      return;
    }

    setSubmitting(true);
    try {
      const effectiveStatus = editingPayload?.team.status ?? 'pendente';
      const editingDocId = editingPayload
        ? (editingPayload.team.docId ?? editingPayload.team.countryCode)
        : null;
      const { teamPayload } = buildRegistrationPayloads(
        form,
        auth.currentUser?.uid ?? 'public',
        form.captainEmail,
        effectiveStatus,
      );
      await submitNationalRegistration(teamPayload, editingDocId);

      setReceipt({
        countryCode: teamPayload.countryCode,
        teamTag: teamPayload.teamTag,
        driverCount: teamPayload.driverCount,
        isUpdate: isEditing,
      });
      setHasAttemptedSubmit(false);
      if (isEditing) {
        onCancelEdit();
      } else {
        setForm({
          countryCode: '',
          teamTag: '',
          captainEmail: '',
          notes: '',
          drivers: createInitialDrivers(),
        });
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
    } catch (err) {
      const details = extractFirebaseErrorDetails(err);
      setSubmitErrorDetail(details);
      const combined = `${details.code} ${details.message}`.toLowerCase();
      if (combined.includes('permission') || combined.includes('permission_denied')) {
        setSubmitErrorKey('permission');
      } else {
        setSubmitErrorKey('generic');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const editingDisplayCountry = editingPayload
    ? getLocalizedCountryName(editingPayload.team.countryCode, locale)
    : '';
  const receiptDisplayCountry = receipt
    ? getLocalizedCountryName(receipt.countryCode, locale)
    : '';

  return (
    <section id="inscricao" className="py-20 lg:py-24 bg-[#09090B] scroll-mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        {/* Section Header */}
        <div className="max-w-2xl mb-12">
          <p className="text-xs sm:text-sm font-medium text-[#D4AF37] mb-2">
            {t.registration.eyebrow}
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#F4F3EF] leading-tight mb-3"
            style={{ textWrap: 'balance' }}
          >
            {isEditing
              ? formatTemplate(t.registration.headingEdit, {
                  country: editingDisplayCountry,
                })
              : t.registration.headingCreate}
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
            {t.registration.description}
          </p>
        </div>

        {/* Registration Receipt Banner */}
        {receipt && (
          <div
            role="status"
            data-testid="registration-receipt"
            className="mb-10 p-6 sm:p-8 bg-[#121215] border border-[#D4AF37]/50"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-[#D4AF37]/15 text-[#E8CA6E] flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#E8CA6E] mb-1">
                  {receipt.isUpdate
                    ? formatTemplate(t.registration.receiptTitleUpdate, {
                        country: receiptDisplayCountry,
                      })
                    : formatTemplate(t.registration.receiptTitleCreate, {
                        country: receiptDisplayCountry,
                      })}
                </h3>
                <p className="text-sm text-[#D4D4D8] leading-relaxed">
                  {formatTemplate(t.registration.receiptBody, {
                    tag: receipt.teamTag,
                    count: receipt.driverCount,
                  })}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Main Registration Form (Open to all visitors — no Google login required) */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-8 bg-[#121215] border border-white/10 p-6 sm:p-8 lg:p-10 space-y-10"
          >
            {/* Step 1: Country, Team Identity & Official Captain Email */}
            <fieldset className="space-y-6">
              <legend className="font-display text-2xl font-semibold text-[#F4F3EF] mb-1">
                {t.registration.step1Legend}
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="country-select"
                    className="block text-xs font-medium text-[#D4D4D8] mb-2"
                  >
                    {t.registration.countryLabel}
                  </label>
                  <select
                    id="country-select"
                    name="countryCode"
                    disabled={isEditing}
                    value={form.countryCode}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    aria-invalid={Boolean(hasAttemptedSubmit && validation.countryError)}
                    className="w-full px-4 py-3 text-sm bg-[#09090B] border border-white/15 text-[#F4F3EF] focus:outline-none focus:border-[#D4AF37] disabled:opacity-60 transition-colors"
                  >
                    <option value="">{t.registration.countryPlaceholder}</option>
                    {(isEditing && selectedCountry && isAutoQualifiedCountry(selectedCountry.code)
                      ? [selectedCountry, ...REGISTERABLE_COUNTRIES]
                      : REGISTERABLE_COUNTRIES
                    ).map((country) => (
                      <option key={country.code} value={country.code}>
                        {getLocalizedCountryName(country.code, locale)} ({country.tag}) —{' '}
                        {getLocalizedRegionName(country.region, locale)}
                      </option>
                    ))}
                  </select>
                  {hasAttemptedSubmit && validation.countryError && (
                    <p role="alert" className="mt-1.5 text-xs text-red-400">
                      {validation.countryError}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="team-tag-input"
                    className="block text-xs font-medium text-[#D4D4D8] mb-2"
                  >
                    {t.registration.teamTagLabel}
                  </label>
                  <input
                    id="team-tag-input"
                    name="teamTag"
                    type="text"
                    maxLength={6}
                    value={form.teamTag}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        teamTag: normalizeTeamTag(e.target.value),
                      }))
                    }
                    placeholder={t.registration.teamTagPlaceholder}
                    aria-invalid={Boolean(hasAttemptedSubmit && validation.teamTagError)}
                    className="w-full px-4 py-3 text-sm font-mono uppercase bg-[#09090B] border border-white/15 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors"
                  />
                  {hasAttemptedSubmit && validation.teamTagError && (
                    <p role="alert" className="mt-1.5 text-xs text-red-400">
                      {validation.teamTagError}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-12">
                  <label
                    htmlFor="captain-email-input"
                    className="block text-xs font-medium text-[#D4D4D8] mb-2"
                  >
                    {t.registration.captainEmailLabel}
                  </label>
                  <input
                    id="captain-email-input"
                    data-testid="captain-email-input"
                    name="captainEmail"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={MAX_EMAIL_LENGTH}
                    value={form.captainEmail}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        captainEmail: e.target.value,
                      }));
                      setSubmitErrorKey(null);
                      setSubmitErrorDetail(null);
                    }}
                    placeholder={t.registration.captainEmailPlaceholder}
                    aria-invalid={Boolean(hasAttemptedSubmit && validation.captainEmailError)}
                    className="w-full px-4 py-3 text-sm bg-[#09090B] border border-white/15 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors"
                  />
                  {hasAttemptedSubmit && validation.captainEmailError && (
                    <p
                      role="alert"
                      data-testid="captain-email-error"
                      className="mt-1.5 text-xs text-red-400"
                    >
                      {validation.captainEmailError}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Step 2: Drivers Roster (6 mandatory drivers) */}
            <fieldset className="pt-8 border-t border-white/8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <legend className="font-display text-2xl font-semibold text-[#F4F3EF]">
                    {t.registration.step2Legend}
                  </legend>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    {t.registration.step2Subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span
                    data-testid="driver-count-indicator"
                    className="font-mono tabular-nums text-xs text-[#E8CA6E]"
                  >
                    {formatTemplate(t.registration.driversCompletedCounter, {
                      completed: completedDriversCount,
                      total: REQUIRED_DRIVERS,
                    })}
                  </span>
                </div>
              </div>

              {hasAttemptedSubmit && validation.rosterError && (
                <p role="alert" className="text-xs text-red-400">
                  {validation.rosterError}
                </p>
              )}

              <div className="divide-y divide-white/10">
                {form.drivers.map((driver, idx) => {
                  const driverErr = validation.driverErrors[driver.id];
                  const slotLabel =
                    idx === 0
                      ? t.registration.slotCaptainLabel
                      : formatTemplate(t.registration.slotDriverLabel, {
                          num: idx + 1,
                        });

                  return (
                    <div
                      key={driver.id}
                      data-testid={`driver-slot-${idx + 1}`}
                      className="py-6 first:pt-2 last:pb-0 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="font-mono text-xs sm:text-sm font-medium text-[#E8CA6E]">
                          {slotLabel}
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor={`${driver.id}-gamertag`}
                            className="block text-xs text-[#A1A1AA] mb-1.5"
                          >
                            {t.registration.gamertagLabel}
                          </label>
                          <input
                            id={`${driver.id}-gamertag`}
                            type="text"
                            maxLength={MAX_GAMERTAG_LENGTH}
                            value={driver.gamertag}
                            onChange={(e) =>
                              handleDriverChange(driver.id, 'gamertag', e.target.value)
                            }
                            placeholder={t.registration.gamertagPlaceholder}
                            aria-invalid={Boolean(hasAttemptedSubmit && driverErr?.gamertag)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/12 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors"
                          />
                          {hasAttemptedSubmit && driverErr?.gamertag && (
                            <p role="alert" className="mt-1 text-xs text-red-400">
                              {driverErr.gamertag}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`${driver.id}-realName`}
                            className="block text-xs text-[#A1A1AA] mb-1.5"
                          >
                            {t.registration.realNameLabel}
                          </label>
                          <input
                            id={`${driver.id}-realName`}
                            type="text"
                            maxLength={MAX_REAL_NAME_LENGTH}
                            value={driver.realName}
                            onChange={(e) =>
                              handleDriverChange(driver.id, 'realName', e.target.value)
                            }
                            placeholder={t.registration.realNamePlaceholder}
                            aria-invalid={Boolean(hasAttemptedSubmit && driverErr?.realName)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/12 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors"
                          />
                          {hasAttemptedSubmit && driverErr?.realName && (
                            <p role="alert" className="mt-1 text-xs text-red-400">
                              {driverErr.realName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`${driver.id}-whatsapp`}
                            className="block text-xs text-[#A1A1AA] mb-1.5"
                          >
                            {t.registration.whatsappLabel}
                          </label>
                          <input
                            id={`${driver.id}-whatsapp`}
                            type="tel"
                            value={driver.whatsapp}
                            onChange={(e) =>
                              handleDriverChange(driver.id, 'whatsapp', e.target.value)
                            }
                            placeholder={t.registration.whatsappPlaceholder}
                            aria-invalid={Boolean(hasAttemptedSubmit && driverErr?.whatsapp)}
                            className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#09090B] border border-white/12 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors"
                          />
                          {hasAttemptedSubmit && driverErr?.whatsapp && (
                            <p role="alert" className="mt-1 text-xs text-red-400">
                              {driverErr.whatsapp}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`${driver.id}-instagram`}
                            className="block text-xs text-[#A1A1AA] mb-1.5"
                          >
                            {t.registration.instagramLabel}
                          </label>
                          <input
                            id={`${driver.id}-instagram`}
                            type="text"
                            value={driver.instagram}
                            onChange={(e) =>
                              handleDriverChange(driver.id, 'instagram', e.target.value)
                            }
                            placeholder={t.registration.instagramPlaceholder}
                            aria-invalid={Boolean(hasAttemptedSubmit && driverErr?.instagram)}
                            className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/12 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors"
                          />
                          {hasAttemptedSubmit && driverErr?.instagram && (
                            <p role="alert" className="mt-1 text-xs text-red-400">
                              {driverErr.instagram}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {/* Step 3: Notes */}
            <div className="pt-8 border-t border-white/8">
              <div className="flex items-baseline justify-between mb-2">
                <label
                  htmlFor="team-notes"
                  className="text-xs font-medium text-[#D4D4D8]"
                >
                  {t.registration.notesLabel}
                </label>
                <span className="font-mono tabular-nums text-xs text-[#71717A]">
                  {form.notes.length} / {MAX_NOTES_LENGTH}
                </span>
              </div>
              <textarea
                id="team-notes"
                rows={3}
                maxLength={MAX_NOTES_LENGTH}
                value={form.notes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder={t.registration.notesPlaceholder}
                className="w-full px-4 py-3 text-sm bg-[#09090B] border border-white/12 text-[#F4F3EF] placeholder:text-[#52525B] focus:outline-none focus:border-[#D4AF37] transition-colors resize-none"
              />
            </div>

            {hasAttemptedSubmit && !validation.valid && (
              <div
                role="alert"
                data-testid="validation-summary"
                className="p-4 bg-red-950/35 border border-red-500/35 flex items-start gap-3 text-sm text-red-200"
              >
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-red-300">
                    {formatTemplate(
                      validation.totalErrorCount === 1
                        ? t.registration.incompleteTitleSingular
                        : t.registration.incompleteTitlePlural,
                      { count: validation.totalErrorCount },
                    )}
                  </p>
                  <p className="text-xs text-red-200/80 mt-0.5">
                    {t.registration.incompleteHint}
                  </p>
                </div>
              </div>
            )}

            {(submitError || submitErrorDetail) && (
              <div
                role="alert"
                data-testid="submit-error-banner"
                className="p-4 bg-red-950/35 border border-red-500/35 text-sm text-red-200 space-y-2.5"
              >
                {submitError && <p className="font-medium text-red-200">{submitError}</p>}
                {submitErrorDetail && (
                  <div className="pt-2 border-t border-red-500/25 font-mono text-xs text-red-200/90 space-y-1 break-words">
                    <p>
                      <span className="text-red-400">error.code:</span> {submitErrorDetail.code}
                    </p>
                    <p>
                      <span className="text-red-400">error.message:</span>{' '}
                      {submitErrorDetail.message}
                    </p>
                    <p data-testid="diagnostic-auth-user">
                      <span className="text-red-400">auth.currentUser:</span>{' '}
                      {authCurrentUserLabel}
                    </p>
                    {submitErrorDetail.path && (
                      <p>
                        <span className="text-red-400">path:</span> {submitErrorDetail.path}
                        {submitErrorDetail.operationType
                          ? ` (${submitErrorDetail.operationType})`
                          : ''}
                      </p>
                    )}
                    {submitErrorDetail.databaseId && (
                      <p>
                        <span className="text-red-400">databaseId:</span>{' '}
                        {submitErrorDetail.databaseId}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  data-testid="submit-registration-btn"
                  disabled={submitting}
                  className="px-7 py-3.5 text-sm sm:text-base font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CA6E]"
                >
                  {submitting
                    ? t.registration.submittingBtn
                    : isEditing
                      ? t.registration.submitUpdateBtn
                      : t.registration.submitCreateBtn}
                </button>

                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-4 py-3 text-sm font-medium text-[#A1A1AA] hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isEditing ? t.registration.cancelEditBtn : t.registration.resetBtn}
                </button>
              </div>

              <p className="text-xs text-[#71717A] max-w-xs leading-relaxed">
                {t.registration.confidentialityNote}
              </p>
            </div>
          </form>

          {/* Live Entry Sheet Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[#121215] border border-white/10 p-6 sm:p-7 space-y-6">
            <div className="pb-5 border-b border-white/8">
              <p className="text-xs text-[#D4AF37] font-medium mb-1">
                {t.registration.summaryEyebrow}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#F4F3EF]">
                {selectedCountry
                  ? formatTemplate(t.registration.summaryTeamTitle, {
                      country: selectedCountryName,
                    })
                  : t.registration.summaryNoCountry}
              </h3>
              <p className="text-xs text-[#A1A1AA] mt-1 font-mono">
                {selectedCountry
                  ? `${form.teamTag || selectedCountry.tag} · ${getLocalizedRegionName(selectedCountry.region, locale)}`
                  : t.registration.summaryChooseCountry}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#A1A1AA]">
                  {t.registration.summaryDriversComplete}
                </span>
                <span className="font-mono tabular-nums text-[#E8CA6E]">
                  {completedDriversCount} / {form.drivers.length}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                {Array.from({ length: MAX_DRIVERS }, (_, idx) => {
                  const isActiveSlot = idx < form.drivers.length;
                  const isComplete = idx < completedDriversCount;
                  return (
                    <div
                      key={idx}
                      className={`h-1.5 transition-colors ${
                        isComplete
                          ? 'bg-[#D4AF37]'
                          : isActiveSlot
                            ? 'bg-white/20'
                            : 'bg-white/6'
                      }`}
                    />
                  );
                })}
              </div>
              <p className="text-xs text-[#71717A] mt-2">
                {t.registration.summaryOfficialRequirement}
              </p>
            </div>

            <div className="pt-5 border-t border-white/8">
              <p className="text-xs text-[#A1A1AA] mb-3">
                {t.registration.summaryCurrentRoster}
              </p>
              <ul className="space-y-2 text-sm">
                {form.drivers.map((d, idx) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <span
                      className={
                        d.gamertag.trim()
                          ? 'text-[#F4F3EF] font-medium truncate'
                          : 'text-[#52525B] italic'
                      }
                    >
                      {d.gamertag.trim() ||
                        formatTemplate(t.registration.summaryDriverPending, {
                          num: idx + 1,
                        })}
                    </span>
                    <span className="font-mono text-[11px] text-[#71717A] shrink-0">
                      {idx === 0
                        ? t.registration.summaryCaptainBadge
                        : formatTemplate(t.registration.summaryDriverBadge, {
                            num: idx + 1,
                          })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-5 border-t border-white/8 space-y-2.5 text-xs">
              <p className="text-[#A1A1AA] font-medium mb-2">
                {t.registration.summaryOfficialChecks}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">
                  {t.registration.summaryCheckCountry}
                </span>
                <span className={selectedCountry ? 'text-[#E8CA6E]' : 'text-[#52525B]'}>
                  {selectedCountry
                    ? t.registration.statusReady
                    : t.registration.statusPending}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">
                  {t.registration.summaryCheckEmail}
                </span>
                <span className={captainEmailValid ? 'text-[#E8CA6E]' : 'text-[#52525B]'}>
                  {captainEmailValid
                    ? t.registration.statusReady
                    : t.registration.statusPending}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">
                  {t.registration.summaryCheckDrivers}
                </span>
                <span
                  className={
                    completedDriversCount === REQUIRED_DRIVERS
                      ? 'text-[#E8CA6E]'
                      : 'text-[#52525B]'
                  }
                >
                  {completedDriversCount === REQUIRED_DRIVERS
                    ? t.registration.statusReady
                    : t.registration.statusPending}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
