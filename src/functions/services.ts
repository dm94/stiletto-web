import { ANALYTICS_CONSENT_KEY } from "@config/analyticsConsentConstants";

const timeCheck = 300000;

const PRESERVED_STORAGE_KEYS = new Set([
  "acceptscookies",
  "i18nextLng",
  "discord-iframe",
  "giscus",
  "cc_cookie",
  ANALYTICS_CONSENT_KEY,
]);

export const getStoredItem = (name: string) => {
  if (name == null) {
    return null;
  }

  let data = localStorage.getItem(name);

  if (data == null) {
    data = sessionStorage.getItem(name);
    if (data != null && localStorage.getItem("acceptscookies")) {
      storeItem(name, data);
    }
  }

  return data;
};

export const storeItem = (name: string, data: string): boolean => {
  if (name == null || data == null) {
    return false;
  }

  try {
    if (localStorage.getItem("acceptscookies")) {
      localStorage.setItem(name, data);
    } else {
      sessionStorage.setItem(name, data);
    }
    return true;
  } catch (error) {
    console.error("Could not save data in storage:", name, error);
    return false;
  }
};

export const getCachedData = (name: string, time = timeCheck) => {
  if (name == null) {
    return null;
  }

  const data = getStoredItem(name);
  const lastDataCheck = getStoredItem(`${name}-lastCheck`);

  if (
    data != null &&
    lastDataCheck != null &&
    Number(lastDataCheck) >= Date.now() - time
  ) {
    return JSON.parse(data);
  }
  return null;
};

export const addCachedData = (name: string, data: unknown) => {
  if (name == null || data == null) {
    return;
  }

  if (!storeItem(name, JSON.stringify(data))) {
    return;
  }
  storeItem(`${name}-lastCheck`, String(Date.now()));
};

const clearStorageExceptPreferences = (storage: Storage): void => {
  for (let index = storage.length - 1; index >= 0; index--) {
    const key = storage.key(index);
    if (key != null && !PRESERVED_STORAGE_KEYS.has(key)) {
      storage.removeItem(key);
    }
  }
};

export const closeSession = () => {
  clearStorageExceptPreferences(localStorage);
  clearStorageExceptPreferences(sessionStorage);
  globalThis.location.reload();
};
