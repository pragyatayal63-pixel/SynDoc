import DOMPurify from 'dompurify';

/**
 * Sanitizes HTML strings with DOMPurify to prevent XSS when rendering
 * or seeding document HTML content.
 */
export function sanitizeHtml(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    USE_PROFILES: { html: true },
  });
}

/**
 * Extracts a plain-text excerpt from sanitized HTML for dashboard cards.
 */
export function extractTextExcerpt(html: string, maxLength = 140): string {
  const clean = sanitizeHtml(html);
  const text = clean
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength).trimEnd()}...`;
}
