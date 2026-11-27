import { create } from 'zustand';
import { translations, Language, TranslationKey } from '../utils/translations';

interface LanguageState {
  language: Language;
  isRtl: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const STORAGE_KEY = 'emp_chatbot_lang';

const getInitialLanguage = (): Language => {
  if (typeof window === 'undefined') return 'ar';
  const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
  if (saved === 'ar' || saved === 'en') return saved;
  return 'ar'; // Default to Arabic for this Empathetic Chatbot
};

const initialLang = getInitialLanguage();
const initialRtl = initialLang === 'ar';

if (typeof document !== 'undefined') {
  document.documentElement.dir = initialRtl ? 'rtl' : 'ltr';
  document.documentElement.lang = initialLang;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: initialLang,
  isRtl: initialRtl,

  setLanguage: (lang: Language) => {
    const isRtl = lang === 'ar';
    if (typeof document !== 'undefined') {
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
      document.documentElement.lang = lang;
      localStorage.setItem(STORAGE_KEY, lang);
    }
    set({ language: lang, isRtl });
  },

  toggleLanguage: () => {
    const nextLang: Language = get().language === 'ar' ? 'en' : 'ar';
    get().setLanguage(nextLang);
  },

  t: (key: TranslationKey, params?: Record<string, string | number>) => {
    const currentLang = get().language;
    const langDict = translations[currentLang] || translations.ar;
    let text: string = langDict[key] || translations.en[key] || key;

    if (params) {
      Object.entries(params).forEach(([paramKey, paramVal]) => {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal));
      });
    }

    return text;
  },
}));
