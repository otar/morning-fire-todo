// The list of the fields that are not valid, with the message of zod (D-136, D-140). For a body that
// is not a form, the path is empty. Then the item contains only the message. An empty list gives no
// text.
import { html } from '#/lib/html.js';

/** @param {{ errors: { path: (string | number)[], message: string }[] }} data */
export function fieldErrors({ errors }) {
  return (
    errors.length > 0 &&
    html`<ul>
      ${errors.map(
        ({ path, message }) => html`<li>${path.length > 0 && `${path.join('.')}: `}${message}</li>`,
      )}
    </ul>`
  );
}
