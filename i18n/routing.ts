import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "as-needed",
  localeCookie: {
    name: "LINDE_LOCALE",
    sameSite: "lax",
  },
});

export type Locale = (typeof routing.locales)[number];
