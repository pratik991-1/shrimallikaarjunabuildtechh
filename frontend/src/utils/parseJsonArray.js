/**
 * Coerce API/DB JSON values into a plain array.
 */
export function parseJsonArray(value) {
  if (value == null) return [];

  if (Array.isArray(value)) return value;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];

    try {
      return parseJsonArray(JSON.parse(trimmed));
    } catch {
      return [trimmed];
    }
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length > 0 && keys.every((key) => /^\d+$/.test(key))) {
      return keys
        .sort((a, b) => Number(a) - Number(b))
        .map((key) => value[key]);
    }

    return [value];
  }

  return [];
}
