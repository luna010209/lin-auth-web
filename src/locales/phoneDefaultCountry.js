import { allLangs } from './allLangs';
import { fallbackLng } from './localesConfig';

// ----------------------------------------------------------------------

/** ISO 3166-1 alpha-2 for phone country picker (en → US/+1, ko → KR/+82, vi → VN/+84, …). */
export function getPhoneCountryCodeForLang(lang) {
  const normalized = lang?.split('-')[0];
  const match = allLangs.find((item) => item.value === normalized);
  if (match?.countryCode) {
    return match.countryCode;
  }
  const fallback = allLangs.find((item) => item.value === fallbackLng);
  return fallback?.countryCode ?? 'US';
}