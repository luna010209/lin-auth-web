import { CONFIG } from '../globalConfig';

function withCacheBust(url, cacheBust) {
  if (cacheBust == null) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${cacheBust}`;
}

function normalizeMediaUrl(url) {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const base = String(CONFIG.s3Url || '').replace(/\/$/, '');
  if (!base) {
    return null;
  }

  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
}

/** Resolve persona avatar URL from API (`avatarUrl`) or legacy `avatarKey` + `VITE_S3_URL`. */
export function resolvePersonaAvatarUrl(persona, cacheBust) {
  if (!persona) return null;

  const fromApi = normalizeMediaUrl(persona.avatarUrl);
  if (fromApi) {
    return withCacheBust(fromApi, cacheBust);
  }

  const key = persona.avatarKey?.trim();
  if (!key) return null;

  const base = String(CONFIG.s3Url || '').replace(/\/$/, '');
  if (!base) return null;

  const url = `${base}/${key.replace(/^\//, '')}`;
  return withCacheBust(url, cacheBust);
}

/** @deprecated use resolvePersonaAvatarUrl */
export function personaAvatarUrl(avatarKeyOrPersona, cacheBust) {
  if (avatarKeyOrPersona == null) return null;
  if (typeof avatarKeyOrPersona === 'object') {
    return resolvePersonaAvatarUrl(avatarKeyOrPersona, cacheBust);
  }
  return resolvePersonaAvatarUrl({ avatarKey: avatarKeyOrPersona }, cacheBust);
}