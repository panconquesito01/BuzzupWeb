import { normalizeLocale, type Locale } from "./i18n/locales";
import type { Account } from "./api";
export type ProfileDetails = {
  gender: string;
  pronouns: string;
  country: string;
  city: string;
  website: string;
  secondaryPhone: string;
  locale: Locale;
  interests: string[];
  showGender: boolean;
  showPronouns: boolean;
  showLocation: boolean;
  showWebsite: boolean;
  showInterests: boolean;
  commercialConsent: boolean;
};
export type PublicProfileDetails = {
  gender: string | null;
  pronouns: string | null;
  country: string | null;
  city: string | null;
  website: string | null;
  interests: string[];
};
export const emptyDetails: ProfileDetails = {
  gender: "",
  pronouns: "",
  country: "",
  city: "",
  website: "",
  secondaryPhone: "",
  locale: "es",
  interests: [],
  showGender: false,
  showPronouns: false,
  showLocation: false,
  showWebsite: false,
  showInterests: false,
  commercialConsent: false,
};
export function mediaId(url?: string | null) {
  return url
    ? (new URL(url, "http://buzzup.local").pathname.split("/").at(-1) ?? null)
    : null;
}
export function detailsOf(me: Account): ProfileDetails {
  return {
    ...emptyDetails,
    ...me.details,
    locale: normalizeLocale(me.details?.locale),
  };
}
