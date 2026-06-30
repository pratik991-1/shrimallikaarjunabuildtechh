import { parseJsonArray } from './parseJsonArray';

/**
 * Merge attribute entries that share the same title into a single group with many types.
 * Supports legacy shapes: { label, values }, { title, types }, and single-type entries.
 */
export function normalizeAttributes(raw) {
  if (!raw) return [];

  const list = parseJsonArray(raw);
  const grouped = new Map();

  list.forEach((attr) => {
    const title = (attr?.title || attr?.label || '').trim();
    if (!title) return;

    const rawTypes = attr?.types ?? attr?.values ?? attr?.type ?? [];
    const types = Array.isArray(rawTypes)
      ? rawTypes
      : typeof rawTypes === 'string'
        ? rawTypes.split(',').map((v) => v.trim()).filter(Boolean)
        : rawTypes
          ? [String(rawTypes)]
          : [];

    if (!grouped.has(title)) {
      grouped.set(title, []);
    }

    const existing = grouped.get(title);
    types.forEach((type) => {
      const value = String(type).trim();
      if (value && !existing.includes(value)) {
        existing.push(value);
      }
    });
  });

  return Array.from(grouped.entries()).map(([title, types]) => ({ title, types }));
}
