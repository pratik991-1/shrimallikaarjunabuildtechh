import { parseJsonArray } from './parseJsonArray';

export function parseProductSpecs(specs) {
  return parseJsonArray(specs)
    .map((spec) => {
      if (!spec || typeof spec !== 'object') {
        const value = String(spec ?? '').trim();
        return value ? { name: value, value: '' } : null;
      }

      const name = String(spec.name || spec.label || spec.key || '').trim();
      const value = String(spec.value ?? spec.val ?? '').trim();
      if (!name && !value) return null;

      return { name, value };
    })
    .filter(Boolean);
}
