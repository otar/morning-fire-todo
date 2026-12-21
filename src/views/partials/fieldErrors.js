// The list of the fields that are not valid, with the message of zod (D-136, D-144). An empty list
// gives no text.
import { html } from '#/lib/html.js';

/** @param {{ path: (string | number)[], message: string }[]} errors */
export function fieldErrors(errors) {
  return (
    errors.length > 0 &&
    html`<ul>
      ${errors.map(({ path, message }) => html`<li>${path.join('.')}: ${message}</li>`)}
    </ul>`
  );
}
