import { DEFAULT_LANGUAGE } from "@config/config";
import { supportedLanguages } from "@config/languages";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";

export const normalizeWikiLanguage = (path: string) =>
  path.replace(/^\/en(?=\/(?:wiki|item|creature)(?:[/?#]|$))/, "");

/**
 * Custom hook that provides language prefix functionality for routes
 * Extracts the current language from URL or i18n state and handles path prefixing
 */
export const useLanguagePrefix = () => {
  const location = useLocation();
  const { i18n } = useTranslation();
  const supportedLangCodes = new Set(
    supportedLanguages.map((lang) => lang.key),
  );

  /**
   * Gets the current language from URL or i18n state
   * @returns The current language code
   */
  const getCurrentLanguage = (): string => {
    // Try to extract the language from the current URL
    const pathSegment = location.pathname.split("/").find(Boolean);
    const firstSegment = pathSegment;

    if (firstSegment && supportedLangCodes.has(firstSegment)) {
      return firstSegment;
    }

    // If not in the URL, use the language from i18n
    return i18n.language?.split("-")[0] ?? DEFAULT_LANGUAGE;
  };

  /**
   * Adds language prefix to a path if needed
   * @param path The path to prefix
   * @returns The path with language prefix
   */
  const getLanguagePrefixedPath = (path: string): string => {
    const currentLang = getCurrentLanguage();

    const absolutePath = path.startsWith("/") ? path : `/${path}`;
    const prefix = absolutePath.split("/")[1];
    return normalizeWikiLanguage(
      supportedLangCodes.has(prefix)
        ? absolutePath
        : `/${currentLang}${absolutePath}`,
    );
  };

  return { getLanguagePrefixedPath, getCurrentLanguage };
};
