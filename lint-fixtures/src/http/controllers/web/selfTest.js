// A self-test file of the layer rules (D-129). See lint-fixtures/src/aggregates/.
// eslint-disable-next-line no-restricted-syntax -- do not rename command or query (D-135)
import { query as command } from '@otar/zeg';
import { html, htmlPage } from '#/lib/html.js';
import GetUser from '#/queries/GetUser.js';

// The import gives query() the name command() (D-135). Thus a reader sees a write, but the
// controller reads.
export async function getUserController(request) {
  const user = await command(new GetUser({ userUlid: request.params.ulid }));
  return htmlPage('User', html`<p>${user.email}</p>`);
}
