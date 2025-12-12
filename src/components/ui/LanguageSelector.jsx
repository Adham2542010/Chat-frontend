import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const languages = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' }
];

const LanguageSelector = () => {
  const { i18n } = useTranslation();

  const handleLanguageChange = (langCode) => {
    i18n.changeLanguage(langCode);
  };

  // Get base language code (e.g., 'en-US' -> 'en')
  const currentLang = i18n.language?.split('-')[0] || 'en';

  return (
    <div className="flex gap-2 flex-wrap">
      {languages.map((lang) => (
        <button
          key={lang.code}
          onClick={() => handleLanguageChange(lang.code)}
          className={`px-4 py-2 rounded-md border transition-colors flex items-center gap-2 ${
            currentLang === lang.code
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background border-border hover:bg-accent'
          }`}
        >
          {lang.code === 'ar' && <span className="text-base">🇸🇦</span>}
          {lang.code === 'en' && <span className="text-base">🇺🇸</span>}
          <span className="text-sm font-medium">{lang.nativeName}</span>
        </button>
      ))}
    </div>
  );
};

export default LanguageSelector;
