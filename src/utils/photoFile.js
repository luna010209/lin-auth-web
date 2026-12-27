// iPhones and iPads turn HEIC into JPEG by themselves when a picker does not ask for HEIC.
const isAppleMobile =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** The most photos in one post. */
export const MAX_POST_PHOTOS = 10;

/** Photo types for a dropzone. lin-auth takes JPEG, PNG and WebP, so HEIC must go through `toJpeg` first. */
export const PHOTO_ACCEPT = {
  'image/jpeg': [],
  'image/png': [],
  'image/webp': [],
  ...(!isAppleMobile && { 'image/heic': ['.heic'], 'image/heif': ['.heif'] }),
};

/** The same types for the `accept` of a file input. */
export const PHOTO_ACCEPT_ATTR = Object.entries(PHOTO_ACCEPT).flat(2).join(',');

/** Some browsers give a HEIC file no type, so its name counts too. */
export const isHeic = (file) =>
  /^image\/hei[cf]$/.test(file.type) || (!file.type && /\.hei[cf]$/i.test(file.name));

export const isPhoto = (file) => file.type in PHOTO_ACCEPT || isHeic(file);

/** Turns a HEIC photo into a JPEG file. Throws when the photo cannot be read. */
export async function toJpeg(file) {
  // About 3 MB, so it is loaded only when someone picks a HEIC photo
  const { heicTo } = await import('heic-to/csp');
  const blob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
  return new File([blob], file.name.replace(/\.hei[cf]$/i, '.jpg'), { type: 'image/jpeg' });
}
