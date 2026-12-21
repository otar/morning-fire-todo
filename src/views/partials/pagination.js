// The links to the first page and to the next page of a list (D-46, D-144). `path` is a path of the
// code, for example '/todos'. `after` is the cursor of the current page, and `next` is the cursor
// of the next page, or null.
import { html } from '#/lib/html.js';

/** @param {{ path: string, limit: number, after?: string, next: string | null }} list */
export function pagination({ path, limit, after, next }) {
  return html`<p>
    ${after !== undefined && html`<a href="${path}?limit=${limit}">First page</a>`}
    ${next !== null && html`<a href="${path}?limit=${limit}&amp;after=${next}">Next page</a>`}
  </p>`;
}
