// A self-test file of the rules of all files (D-84). No layer block applies to this file. Thus it
// gets the same rules as a test file. See test/lint-fixtures/src/aggregates/.
import { Zeg } from '@otar/zeg';
import { env, exports } from 'cloudflare:workers';
import { EventStore, testEvent } from 'durable-events';
import { vi } from 'vitest';
import { z } from 'zod';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- the classic zod API (D-32)
import { z as mini } from 'zod/mini';
// eslint-disable-next-line no-restricted-imports -- the Workers Vitest plugin (D-16)
import { defineWorkersConfig } from '@cloudflare/vitest-pool-workers/config';
// eslint-disable-next-line no-restricted-imports -- the import alias (D-127)
import UserRegistered from '../src/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- the import alias (D-127)
import { helper } from './helpers/helper.js';

export async function selfTest(request) {
  const body = await request.json().catch(() => null);
  // eslint-disable-next-line no-restricted-syntax -- request.json() without catch() (D-37)
  const other = await request.json();
  // eslint-disable-next-line no-restricted-syntax -- z.ulid() without uppercase() (D-35)
  const schema = z.object({ after: z.ulid(), before: z.ulid().uppercase() });
  // eslint-disable-next-line no-restricted-syntax -- an unknown error code (D-41)
  const error = Object.assign(new Error('Text.'), { code: 'NOT_FUOND' });
  // eslint-disable-next-line no-restricted-syntax -- a subclass of EventStore (D-54)
  class Store extends EventStore {}
  // eslint-disable-next-line no-restricted-syntax -- vi.resetModules (D-89)
  vi.resetModules();
  // eslint-disable-next-line no-restricted-syntax -- html() as a function (D-128)
  const page = html('<p>text</p>');
  // A test file can use these forms. No layer rule applies to it (D-129).
  const commands = import.meta.glob('../src/commands/*.js', { eager: true });
  const user = await env.SELF_TEST_READ_MODEL.getByName('global').getUser(body.ulid);
  return { other, schema, error, Store, page, commands, user };
}
