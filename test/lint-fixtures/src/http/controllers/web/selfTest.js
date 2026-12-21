// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
// eslint-disable-next-line no-restricted-syntax -- do not rename command or query (D-135)
import { query as command } from '@otar/zeg';
import { htmlPage } from '#/lib/html.js';
import GetUser from '#/queries/GetUser.js';
import { accountPage } from '#/views/pages/account.js';
// eslint-disable-next-line no-restricted-imports -- a controller imports only the page views (D-129, D-144)
import { appLayout } from '#/views/layouts/app.js';
// eslint-disable-next-line no-restricted-imports -- a controller imports only the page views (D-129, D-144)
import { todoItem } from '#/views/partials/todoItem.js';
// eslint-disable-next-line no-restricted-syntax -- a controller makes no HTML. It uses a page view (D-144)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-syntax -- a controller makes no HTML. It uses a page view (D-144)
import { raw } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-syntax -- a controller makes no HTML. It uses a page view (D-144)
import * as htmlHelpers from '#/lib/html.js';

// The import gives query() the name command() (D-135). Thus a reader sees a write, but the
// controller reads.
export async function getUserController(request) {
  const account = await command(new GetUser({ userUlid: request.params.ulid }));
  return htmlPage(accountPage({ user: request.user, account }));
}
