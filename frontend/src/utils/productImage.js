export const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1590786275628-309e52d713be?q=80&w=600';

export function normalizeImageUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.startsWith('//')
        ? `https:${trimmed}`
        : `https://${trimmed}`;

    return new URL(withProtocol).href;
  } catch {
    return '';
  }
}

export function normalizeImageList(urls) {
  if (!Array.isArray(urls)) return [];
  return urls.map((url) => normalizeImageUrl(url)).filter(Boolean);
}

export function getProductImageUrl(url, fallback = FALLBACK_PRODUCT_IMAGE) {
  return normalizeImageUrl(url) || fallback;
}
