// A self-test file of the layer rules (D-129). Only ESLint reads this file. A comment with
// "eslint-disable-next-line" comes before each line that must break a rule. If the rule does not
// find the line, ESLint reports the comment as unused, and the script lint fails. Each other line
// must obey all rules.
import { AggregateRoot } from 'durable-events';
import UserRegistered from '#/events/UserRegistered.js';
// eslint-disable-next-line no-restricted-imports -- an aggregate has no bindings (D-129)
import { env } from 'cloudflare:workers';
// eslint-disable-next-line no-restricted-imports -- an aggregate dispatches no command (D-129)
import { command } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- an aggregate dispatches no query (D-129)
import { query } from '@otar/zeg';
// eslint-disable-next-line no-restricted-imports -- only AggregateRoot comes from durable-events (D-129)
import { ulid } from 'durable-events';
// eslint-disable-next-line no-restricted-imports -- an aggregate imports no read-model class (D-129)
import { UsersReadModel } from '#/read-models/UsersReadModel.js';
// eslint-disable-next-line no-restricted-imports -- an aggregate imports no query (D-129)
import GetUser from '#/queries/GetUser.js';
// eslint-disable-next-line no-restricted-imports -- an aggregate imports no second aggregate (D-129)
import OtherAggregateRoot from './OtherAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- an aggregate imports no second aggregate (D-129)
import SecondAggregateRoot from '#/aggregates/SecondAggregateRoot.js';
// eslint-disable-next-line no-restricted-imports -- an aggregate imports no helper (D-129)
import { html } from '#/lib/html.js';
// eslint-disable-next-line no-restricted-imports -- the table does not name this package (D-129)
import { Resend } from 'resend';
// eslint-disable-next-line no-restricted-imports -- the rule also examines "export from" (D-129)
export { z } from 'zod';

// eslint-disable-next-line no-restricted-syntax -- no for await (D-134)
for await (const user of []) {
  console.log(user);
}

export default class SelfTestAggregateRoot extends AggregateRoot {
  email = null;

  register(email) {
    if (this.email !== null) {
      throw Object.assign(new Error('The user exists already.'), { code: 'DOMAIN_RULE' });
    }
    this.recordThat(new UserRegistered({ email, at: new Date().toISOString() }));
  }

  // eslint-disable-next-line no-restricted-syntax -- no async function (D-52, D-134)
  async asyncMethod() {}

  awaitInArrow(readModel) {
    // eslint-disable-next-line no-restricted-syntax -- no async function (D-52, D-134)
    return async () => {
      // eslint-disable-next-line no-restricted-syntax -- no await (D-134)
      await readModel.getUser(this.ulid);
    };
  }

  thenOfStub(readModel) {
    // eslint-disable-next-line no-restricted-syntax -- no then() of a promise (D-134)
    readModel.getUser(this.ulid).then((user) => this.recordThat(new UserRegistered(user)));
  }

  catchOfStub(readModel) {
    // eslint-disable-next-line no-restricted-syntax -- no catch() of a promise (D-134)
    readModel.getUser(this.ulid).catch(() => null);
  }

  finallyOfStub(readModel) {
    // eslint-disable-next-line no-restricted-syntax -- no finally() of a promise (D-134)
    readModel.getUser(this.ulid).finally(() => null);
  }

  // eslint-disable-next-line no-restricted-syntax -- env is not a parameter (D-26, D-129)
  envParameter(email, env) {
    // eslint-disable-next-line no-restricted-syntax -- no read-model binding (D-21, D-23, D-124, D-129)
    return env.SELF_TEST_READ_MODEL;
  }

  eventStore() {
    // eslint-disable-next-line no-restricted-syntax -- only durable-events uses the binding of the event store (D-54)
    return env.SELF_TEST_EVENT_STORE;
  }

  saveInMethod() {
    // eslint-disable-next-line no-restricted-syntax -- the command handler calls save() (D-22, D-52)
    this.save();
  }

  fetchInMethod() {
    // eslint-disable-next-line no-restricted-globals -- no input and no output (D-134)
    fetch('https://example.com');
  }

  globalFetchInMethod() {
    // eslint-disable-next-line no-restricted-globals -- the rule also finds globalThis.fetch (D-134)
    globalThis.fetch('https://example.com');
  }

  promiseInMethod(readModel) {
    // eslint-disable-next-line no-restricted-globals -- no promise (D-134)
    return Promise.resolve(readModel);
  }

  timers() {
    // eslint-disable-next-line no-restricted-globals -- no timer (D-134)
    setTimeout(() => null, 1);
    // eslint-disable-next-line no-restricted-globals -- no timer (D-134)
    setInterval(() => null, 1);
  }

  socket() {
    // eslint-disable-next-line no-restricted-globals -- no input and no output (D-134)
    return new WebSocket('wss://example.com');
  }

  cache() {
    // eslint-disable-next-line no-restricted-globals -- no input and no output (D-134)
    return caches.default;
  }

  dynamicImport() {
    // eslint-disable-next-line no-restricted-syntax -- no dynamic import() (D-129)
    return import('#/read-models/UsersReadModel.js');
  }

  glob() {
    // eslint-disable-next-line no-restricted-syntax -- import.meta.glob is only for the Worker entry (D-123, D-129)
    return import.meta.glob('#/read-models/*.js', { eager: true });
  }

  /** @param {import('durable-events').Recorded} event */
  applyEvents(event) {
    switch (true) {
      case event instanceof UserRegistered:
        this.email = event.email;
        break;
    }
  }
}
