/**
 * Escape a string for safe insertion into HTML.
 * Uses the browser's own text node escaping via textContent/innerHTML.
 */
export function escHtml(str: string): string {
  const d = document.createElement('span');
  d.textContent = str || '';
  return d.innerHTML;
}
