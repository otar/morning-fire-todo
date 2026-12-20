// The Worker entry (D-120). It calls Zeg() and setupDurableEvents(), exports the Durable Object
// classes, and handles the requests and the cron trigger.
import { Zeg } from '@otar/zeg';
import { ConsumerError, redeliver, setupDurableEvents, stats } from 'durable-events';
import { router } from '#/http/router.js';
import { background } from '#/middleware/background.js';
import { logDispatch } from '#/middleware/logDispatch.js';
import { traceDispatch } from '#/middleware/traceDispatch.js';

// Zeg needs the glob output without the option "import" (fact 3 of docs/decisions.md). The glob
// patterns stay relative. They do not use the import aliases (D-123, D-127).
Zeg({
  commands: import.meta.glob('./commands/*.js', { eager: true }),
  queries: import.meta.glob('./queries/*.js', { eager: true }),
  middleware: [logDispatch, background, traceDispatch],
});

// durable-events needs the default export of each file (fact 3 of docs/decisions.md). The library
// sorts the paths of the consumers. Thus each projection runs before each reactor (D-124).
setupDurableEvents({
  events: import.meta.glob('./events/*.js', { eager: true, import: 'default' }),
  consumers: import.meta.glob(['./consumers/projections/*.js', './consumers/reactors/*.js'], {
    eager: true,
    import: 'default',
  }),
});

export { EventStore } from 'durable-events';
export { TodosReadModel } from '#/read-models/TodosReadModel.js';
export { UsersReadModel } from '#/read-models/UsersReadModel.js';
export { AuthStore } from '#/stores/AuthStore.js';

export default {
  fetch(request) {
    return router.fetch(request);
  },

  // The cron trigger calls this function. It delivers the stopped deliveries again (D-79). If the
  // project has no consumers, remove this function and the cron trigger. Without consumers,
  // redeliver() throws a USAGE error.
  async scheduled() {
    const { errors } = await redeliver({ limit: 50 });
    for (const { aggregateUlid, error } of errors) {
      console.error({
        message: 'redelivery failed',
        aggregateUlid,
        // JSON.stringify() of an Error gives "{}". With the list of the fields, the log line
        // contains these fields of the error and of each cause (D-72).
        error:
          error instanceof ConsumerError
            ? error.toJSON()
            : JSON.parse(
                JSON.stringify(error ?? null, ['name', 'message', 'code', 'stack', 'cause']),
              ),
      });
    }
    const { stoppedDeliveries } = await stats();
    if (stoppedDeliveries > 0) {
      console.warn({ message: 'stopped deliveries', stoppedDeliveries });
    }
  },
};
