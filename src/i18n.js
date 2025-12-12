import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslation from './locales/en/translation.json';
import arTranslation from './locales/ar/translation.json';

const resources = {
  en: { translation: enTranslation },
  ar: { translation: arTranslation }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'ar'],
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    }
  });

// Set document direction based on language
const setDirection = (lng) => {
  // Handle language codes like 'en-US' -> 'en'
  const baseLang = lng?.split('-')[0] || 'en';
  document.documentElement.dir = baseLang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = baseLang;
};

// Set initial direction
setDirection(i18n.language);

// Update direction on language change
i18n.on('languageChanged', setDirection);

export default i18n;
