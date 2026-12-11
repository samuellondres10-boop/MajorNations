import type { Region, TeamStatus } from '../data/countries';

export type LocaleCode = 'pt' | 'en' | 'es' | 'fr' | 'de' | 'it' | 'ja' | 'id';

export interface LocaleOption {
  code: LocaleCode;
  shortLabel: string;
  nativeName: string;
  regionHint: string;
  htmlLang: string;
}

export interface CornerTranslation {
  name: string;
  sector: string;
  speedProfile: string;
  description: string;
}

export interface DaytonaPhotoTranslation {
  alt: string;
  caption: string;
}

export interface ValidationMessages {
  selectCountry: string;
  countryAlreadyTaken: string; // {country}
  invalidTeamTag: string;
  invalidCaptainEmail: string;
  notesTooLong: string; // {max}
  exactDriversRequired: string; // {count}
  gamertagRequired: string; // {max}
  duplicateGamertag: string;
  realNameRequired: string;
  invalidWhatsapp: string;
  invalidInstagram: string;
}

export interface TranslationDictionary {
  meta: {
    pageTitle: string;
  };
  languageSwitcher: {
    ariaLabel: string;
    menuLabel: string;
    label: string;
  };
  nav: {
    mainAriaLabel: string;
    mobileAriaLabel: string;
    event: string;
    requirements: string;
    daytona2026: string;
    registration: string;
    adminPanel: string;
    ctaRegister: string;
    openMenuAria: string;
    closeMenuAria: string;
  };
  hero: {
    countryYear: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    logoAlt: string;
    specDurationLabel: string;
    specDriversLabel: string;
    specCircuitSub: string;
    specChampionshipSub: string;
  };
  event: {
    eyebrow: string;
    heading: string;
    description: string;
    metaHostLabel: string;
    metaHostValue: string;
    metaDurationLabel: string;
    metaDurationValue: string;
    metaRosterLabel: string;
    metaRosterValue: string;
    metaCredentialLabel: string;
    requirementsEyebrow: string;
    requirementsHeading: string;
    requirements: readonly {
      index: string;
      title: string;
      description: string;
    }[];
  };
  lemans3d: {
    canvasAriaLabel: string;
    webglFallbackTitle: string;
    webglFallbackBody: string;
    badgeTitle: string;
    badgeHint: string;
    overviewBtnAria: string;
    overviewBtnLabel: string;
    hideCornersAria: string;
    showCornersAria: string;
    hideCornersLabel: string;
    exploreCornersLabel: string;
    turnPrefix: string;
    prevCornerAria: string;
    nextCornerAria: string;
    overviewTitle: string;
    overviewHint: string;
    startTourBtn: string;
    cornersTablistAria: string;
    corners: Record<string, CornerTranslation>;
  };
  daytona2026: {
    eyebrow: string;
    heading: string;
    introPrefix: string;
    editionName: string;
    introSuffix: string;
    championBadge: string;
    championTeamHeading: string;
    championSummary: string;
    championDriversLabel: string;
    strategistLabel: string;
    carouselAriaLabel: string;
    originalPhotoNote: string;
    prevPhotoAria: string;
    nextPhotoAria: string;
    viewPhotoAria: string; // {index}, {caption}
    photos: Record<string, DaytonaPhotoTranslation>;
  };
  registration: {
    eyebrow: string;
    headingCreate: string;
    headingEdit: string; // {country}
    description: string;
    receiptTitleCreate: string; // {country}
    receiptTitleUpdate: string; // {country}
    receiptBody: string; // {tag}, {count}
    captainAccountLabel: string;
    checkingSession: string;
    captainFallbackName: string;
    connectGooglePrompt: string;
    signOutBtn: string;
    signInGoogleBtn: string;
    connectingBtn: string;
    ownTeamSaved: string; // {country}, {count}
    viewOrEditBtn: string;
    step1Legend: string;
    countryLabel: string;
    countryPlaceholder: string;
    teamTagLabel: string;
    teamTagPlaceholder: string;
    captainEmailLabel: string;
    captainEmailPlaceholder: string;
    step2Legend: string;
    step2Subtitle: string;
    driversCompletedCounter: string; // {completed}, {total}
    slotCaptainLabel: string;
    slotDriverLabel: string; // {num}
    gamertagLabel: string;
    gamertagPlaceholder: string;
    realNameLabel: string;
    realNamePlaceholder: string;
    whatsappLabel: string;
    whatsappPlaceholder: string;
    instagramLabel: string;
    instagramPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    incompleteTitleSingular: string; // {count}
    incompleteTitlePlural: string; // {count}
    incompleteHint: string;
    authPanelAria: string;
    authPanelTitle: string;
    authPanelBody: string; // {country}, {count}
    authPanelConfirmBtn: string;
    authPanelSendingBtn: string;
    authPanelReviewBtn: string;
    submitCreateBtn: string;
    submitUpdateBtn: string;
    submittingBtn: string;
    resetBtn: string;
    cancelEditBtn: string;
    confidentialityNote: string;
    errorPermission: string;
    errorGenericSave: string;
    errorGooglePopup: string;
    errorUnauthorizedDomain: string; // {domain}
    loginRequiredToSubmit: string;
    summaryEyebrow: string;
    summaryTeamTitle: string; // {country}
    summaryNoCountry: string;
    summaryChooseCountry: string;
    summaryDriversComplete: string;
    summaryOfficialRequirement: string;
    summaryCurrentRoster: string;
    summaryDriverPending: string; // {num}
    summaryCaptainBadge: string;
    summaryDriverBadge: string; // {num}
    summaryOfficialChecks: string;
    summaryCheckCountry: string;
    summaryCheckEmail: string;
    summaryCheckDrivers: string;
    summaryCheckGoogle: string;
    statusReady: string;
    statusPending: string;
    statusConnected: string;
    statusOnFinish: string;
  };
  adminGrid: {
    eyebrow: string;
    heading: string;
    statRegistered: string; // {count}
    statConfirmed: string; // {count}
    statDrivers: string; // {count}
    filterRegionAria: string;
    allRegions: string;
    searchLabel: string;
    searchPlaceholder: string;
    clearSearchAria: string;
    emptyTitleNoTeams: string;
    emptyTitleFiltered: string;
    emptyBodyNoTeams: string;
    emptyBodyFiltered: string;
    clearFiltersBtn: string;
    driversOfSix: string; // {count}
    driversGamertagsLabel: string;
    captainPrefix: string;
    openFullSheet: string;
  };
  adminPanel: {
    eyebrow: string;
    liveTag: string;
    heading: string;
    exportCsvBtn: string;
    exportedCsvToast: string;
    closeAria: string;
    statTotalTeams: string;
    statConfirmed: string;
    statPending: string;
    statDrivers: string;
    allStatuses: string;
    searchPlaceholder: string;
    submittedAtLabel: string;
    submittedRecentFallback: string;
    copyTeamBtn: string;
    copiedTeamBtn: string;
    loadingRoster: string;
    rosterUnavailable: string;
    colSlot: string;
    colRole: string;
    colGamertag: string;
    colRealName: string;
    colWhatsapp: string;
    colInstagram: string;
    notesLabel: string;
    noNotes: string;
    captainEmailLabel: string;
    driversHeadingClipboard: string;
    driverColPrefix: string;
    countryLabel: string;
    countryCodeLabel: string;
    tagLabel: string;
    regionLabel: string;
    statusLabel: string;
    loadError: string;
    confirmBtn: string;
    confirmSendEmailBtn: string;
    sendingEmailBtn: string;
    confirmEmailSuccess: string; // {country}, {email}
    confirmEmailError: string; // {country}
    missingCaptainEmailError: string;
    markPendingBtn: string;
    deleteBtn: string;
    confirmDeletePrompt: string;
    confirmDeleteYes: string;
    confirmDeleteCancel: string;
    emptyTitle: string;
    emptyBody: string;
    emptyFilteredTitle: string;
    emptyFilteredBody: string;
    clearFiltersBtn: string;
  };
  modal: {
    teamTitle: string; // {country}
    closeAria: string;
    rosterHeading: string;
    driversOfSix: string; // {count}
    loadingPrivate: string;
    privateLoadError: string;
    privateUnavailable: string;
    whatsappPrefix: string;
    captainEmailLabel: string;
    teamNotesLabel: string;
    raceControlLabel: string;
    confirmTeamBtn: string;
    markPendingBtn: string;
    editRosterBtn: string;
    deleteBtn: string;
    confirmDeletePrompt: string;
    confirmDeleteYes: string;
    confirmDeleteBack: string;
  };
  footer: {
    subtitle: string;
    navAriaLabel: string;
    home: string;
    event: string;
    requirements: string;
    daytona2026: string;
    registration: string;
    adminAccess: string;
    restrictedAccess: string;
    copyright: string;
  };
  errorBoundary: {
    title: string;
    body: string;
    reloadBtn: string;
  };
  regions: Record<Region, string>;
  statuses: Record<TeamStatus, string>;
  statusesDetailed: Record<TeamStatus, string>;
  roles: Record<'capitao' | 'titular' | 'reserva', string>;
  validation: ValidationMessages;
}
