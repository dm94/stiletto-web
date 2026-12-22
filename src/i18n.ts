import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import HttpApi from "i18next-http-backend";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE } from "./config/config";
import { supportedLanguages } from "./config/languages";

const languageWhitelist = supportedLanguages.map((lang) => lang.key);

const prefix = location.pathname.split("/")[1];
const urlLanguage = languageWhitelist.includes(prefix)
  ? prefix
  : document.getElementById("wiki-data")
    ? DEFAULT_LANGUAGE
    : undefined;

export const translationsReady = i18n
  .use(HttpApi)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    lng: urlLanguage,
    fallbackLng: DEFAULT_LANGUAGE,
    debug: false,
    preload: [DEFAULT_LANGUAGE],
    ns: ["translation", "items"],
    defaultNS: "translation",
    supportedLngs: languageWhitelist,
    detection: {
      order: ["localStorage", "navigator"],
      convertDetectedLanguage: (lng: string) => lng.toLowerCase(),
      caches: urlLanguage ? [] : ["localStorage"],
    },
    backend: {
      loadPath: "/locales/{{lng}}/{{ns}}.json",
      crossDomain: true,
    },
  });

export default i18n;
