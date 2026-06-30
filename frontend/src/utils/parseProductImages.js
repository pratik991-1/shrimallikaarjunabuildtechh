/**
 * Normalize product.images from API/DB into a string array.
 */
export function parseProductImages(images) {
  if (!images) return [];

  if (Array.isArray(images)) {
    return images.map((url) => String(url).trim()).filter(Boolean);
  }

  if (typeof images === 'string') {
    const trimmed = images.trim();
    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((url) => String(url).trim()).filter(Boolean);
      }
      return [String(parsed).trim()].filter(Boolean);
    } catch {
      return [trimmed];
    }
  }

  return [];
}
