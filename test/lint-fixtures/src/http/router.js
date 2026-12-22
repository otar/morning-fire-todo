// A self-test file of the layer rules (D-129). See test/lint-fixtures/src/aggregates/.
import { ConcurrencyError, ConsumerError } from 'durable-events';
import { Router } from 'itty-router';
import { ZodError } from 'zod';
import { apiRoutes } from '#/http/routes/api.js';
import { htmlPage } from '#/lib/html.js';
import { errorPage } from '#/views/pages/error.js';
// eslint-disable-next-line no-restricted-syntax -- the router makes no HTML. It uses the page view of the error page (D-140)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- only Router comes from itty-router (D-40)
import { AutoRouter } from 'itty-router';
// eslint-disable-next-line no-restricted-imports -- the router imports no controller (D-129)
import { getUserController } from '#/http/controllers/api/users.js';
// eslint-disable-next-line no-restricted-imports -- only ZodError comes from zod in the router (D-129)
import { z } from 'zod';
// eslint-disable-next-line no-restricted-imports -- the router dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the router dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- the router loads no aggregate (D-129)
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- the router imports no read-model class (D-129)
import { UsersReadModel } from '#/read-models/UsersReadModel.js';
// eslint-disable-next-line no-restricted-imports -- the router has no bindings (D-26)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- the router imports only the page views (D-129, D-140)
import { appLayout } from '#/views/layouts/app.js';

export const router = Router();

export function readModel() {
  // eslint-disable-next-line no-restricted-syntax -- only a query handler and a projection use a read-model binding (D-21, D-23, D-124, D-129)
  return env.SELF_TEST_READ_MODEL;
}
