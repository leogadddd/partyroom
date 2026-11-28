import { getRequestConfig } from "next-intl/server";

/**
 * English only at launch. To add a language: copy messages/en.json to
 * messages/<lang>.json, translate it, and pick the locale here (e.g. from the
 * Accept-Language header or a cookie set by a language switcher).
 */
export const LOCALES = ["en"] as const;
export const DEFAULT_LOCALE = "en";

export default getRequestConfig(async () => {
  const locale = DEFAULT_LOCALE;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
