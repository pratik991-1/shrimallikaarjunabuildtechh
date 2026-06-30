export function normalizeHighlightsInput(highlights) {
  if (highlights == null) return null;
  if (!Array.isArray(highlights)) return null;

  const cleaned = highlights
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        return String(item.text || item.value || item.highlight || item.title || '').trim();
      }
      return String(item ?? '').trim();
    })
    .filter(Boolean);

  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeSpecsInput(specs) {
  if (specs == null) return null;
  if (!Array.isArray(specs)) return null;

  const cleaned = specs
    .map((spec) => {
      if (!spec || typeof spec !== 'object') {
        const value = String(spec ?? '').trim();
        return value ? { name: value, value: '' } : null;
      }

      const name = String(spec.name || spec.label || spec.key || '').trim();
      const value = String(spec.value ?? spec.val ?? '').trim();
      if (!name) return null;

      return { name, value };
    })
    .filter(Boolean);

  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeHighlightsOutput(highlights) {
  return normalizeHighlightsInput(highlights) ?? undefined;
}

export function normalizeSpecsOutput(specs) {
  return normalizeSpecsInput(specs) ?? undefined;
}
