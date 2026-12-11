import { Component, type ErrorInfo, type ReactNode } from 'react';
import { LOCALE_STORAGE_KEY, TRANSLATIONS, resolveInitialLocale } from '../i18n';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

function getFallbackCopy() {
  let queryLang: string | null = null;
  let storedLang: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      queryLang = new URLSearchParams(window.location.search).get('lang');
    } catch {
      queryLang = null;
    }
    try {
      storedLang = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      storedLang = null;
    }
  }
  const locale = resolveInitialLocale({ queryLang, storedLang });
  return TRANSLATIONS[locale].errorBoundary;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || '',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const copy = getFallbackCopy();
      return (
        <div className="min-h-screen bg-[#09090B] text-[#F4F3EF] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-[#121215] border border-white/10 p-8 text-center">
            <h1 className="font-display text-3xl font-semibold tracking-wide text-[#E8CA6E] mb-3">
              {copy.title}
            </h1>
            <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6">
              {copy.body}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] hover:bg-[#E8CA6E] transition-colors cursor-pointer"
            >
              {copy.reloadBtn}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
