// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { html } from '#/lib/html.js';
import { appLayout } from '#/views/layouts/app.js';
import { todoItem } from '#/views/partials/todoItem.js';
// eslint-disable-next-line no-restricted-imports -- a view has no bindings (D-129, D-144)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- a view dispatches no command (D-129, D-144)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a view dispatches no query (D-129, D-144)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- a view imports no message (D-129, D-144)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- from src/lib/, a view imports only the tag html (D-129, D-144)
import { hashToken } from '#/lib/auth.js';
// eslint-disable-next-line no-restricted-imports -- a view imports no controller (D-129, D-144)
import { getUserController } from '#/http/controllers/web/users.js';
// eslint-disable-next-line no-restricted-imports -- the table permits no import in a view from its folder (D-127, D-129)
import { todosPage } from './todos.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { marked } from 'marked';

// A page view gets all data in its arguments. It puts the content into a layout, and it can use a
// partial. These lines are correct (D-144).
export function selfTestPage({ user, todos }) {
  return appLayout(
    { title: 'Self test', user },
    html`<ul>
      ${todos.map(todoItem)}
    </ul>`,
  );
}

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- no read-model binding in a view (D-21, D-23, D-129, D-144)
  return env.SELF_TEST_READ_MODEL;
}

export function allBindings() {
  // eslint-disable-next-line no-restricted-syntax -- env only in the form env.NAME (D-26, D-129)
  return env;
}
