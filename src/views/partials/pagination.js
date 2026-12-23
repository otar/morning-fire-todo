// The links to the first page and to the next page of a list (D-46, D-140). `name` is the name of the
// route of the list, for example 'todos.index' (D-141). `after` is the cursor of the current page,
// and `next` is the cursor of the next page, or null.
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';

/** @param {{ name: string, limit: number, after?: string, next: string | null }} list */
export function pagination({ name, limit, after, next }) {
  return html`<p>
    ${after !== undefined && html`<a href="${route(name, {}, { limit })}">First page</a>`}
    ${next !== null && html`<a href="${route(name, {}, { limit, after: next })}">Next page</a>`}
  </p>`;
}
