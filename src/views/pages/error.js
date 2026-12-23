// The error page: a small page with the status, in the layout (D-42, T-04, D-140). `title` is the
// status and its text, for example "404 Not Found". For status 400, `errors` gives the fields that
// are not valid.
import { html } from '#/lib/html.js';
import { appLayout } from '#/views/layouts/app.js';
import { fieldErrors } from '#/views/partials/fieldErrors.js';

/**
 * @param {{
 *   user: import('#/views/layouts/app.js').LayoutUser,
 *   title: string,
 *   detail: string,
 *   errors?: { path: (string | number)[], message: string }[],
 * }} data
 */
export function errorPage({ user, title, detail, errors = [] }) {
  return appLayout(
    { title, user },
    html`<h1>${title}</h1>
      <p>${detail}</p>
      ${fieldErrors({ errors })}`,
  );
}
