// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';
import { appLayout } from '#/views/layouts/app.js';
import { fieldErrors } from '#/views/partials/fieldErrors.js';
// eslint-disable-next-line no-restricted-imports -- a view has no bindings (D-129, D-140)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a view dispatches no command (D-129, D-140)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a view dispatches no query (D-129, D-140)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a view imports no message (D-129, D-140)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a view imports only html.js and routes.js (D-129, D-140, D-141)
import { readModel } from '#/lib/durableObjects.js';
// eslint-disable-next-line no-restricted-imports -- a view imports no controller (D-129, D-140)
import { getUserController } from '#/http/controllers/web/users.js';
// eslint-disable-next-line no-restricted-imports -- the table permits no import in a view from its folder (D-127, D-129)
import { userPage } from './user.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { marked } from 'marked';

// A page view gets all data in its argument. It puts the content into a layout, and it can use a
// partial. It makes the URL of a link with route(). These lines are correct (D-140, D-141).
export function selfTestPage({ ulid, errors }) {
  return appLayout(
    { title: 'Self test' },
    html`<h1>Self test</h1>
      <a href="${route('users.show', { ulid })}">User</a>
      ${fieldErrors({ errors })}`,
  );
}

export function selfTestReadModel() {
  // eslint-disable-next-line no-restricted-syntax -- no read-model binding in a view (D-21, D-23, D-129, D-140)
  return env.SELF_TEST_READ_MODEL;
}

export function allBindings() {
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}
