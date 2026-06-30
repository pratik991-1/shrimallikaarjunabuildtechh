import { parseJsonArray } from './parseJsonArray';

export function parseProductHighlights(highlights) {
  return parseJsonArray(highlights)
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        return String(item.text || item.value || item.highlight || item.title || '').trim();
      }
      return String(item ?? '').trim();
    })
    .filter(Boolean);
}
