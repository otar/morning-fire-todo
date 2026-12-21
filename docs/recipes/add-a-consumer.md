# Add a consumer

A consumer gets the new events of all aggregates. A projection writes a read model, and a reactor dispatches a follow-up command (D-24). The example adds the reactor `WorkspaceReactor`. It opens one workspace for each new user.

The follow-up command saves a new aggregate. Thus the reactor and the handler obey the durable-events pattern "A reactor that makes a new aggregate" (D-59).

1. Give the consumer a name and a folder (D-50, D-124):
   - For a projection, use a noun and `Projection`, for example `WorkspacesProjection.js`. Put the file in `src/consumers/projections/`.
   - For a reactor, use a noun and `Reactor`, for example `WorkspaceReactor.js`. Put the file in `src/consumers/reactors/`.
   - Do not put a number in the file name. The folder sets the order: each projection runs before each reactor (D-124).
   - Do not make the consumer depend on another consumer in the same folder (D-124).
   - Do not put the file directly in `src/consumers/`. The consumer glob of the Worker entry reads only the two folders (D-123).
2. For a projection, do the recipe [Add a read-model class](add-a-read-model-class.md) now. That recipe makes the projection `WorkspacesProjection` in `src/consumers/projections/`, and its test. Its test replaces the consumer test of step 8. Do not make the consumer file in this recipe. Then do only steps 9 to 13 of this recipe.
3. For a reactor that makes a new aggregate, add the event and the aggregate class of the new aggregate. `WorkspaceAggregateRoot` is also the example of a first aggregate class.

   `src/events/WorkspaceOpened.js`:

   ```js
   // A workspace opened. The class name is stored data. To rename the class, add the old name to
   // `static formerNames` (D-50). The constructor has one parameter: an object with named fields (D-38).
   export default class WorkspaceOpened {
     /** @param {{ ownerUlid: string }} fields */
     constructor({ ownerUlid }) {
       this.ownerUlid = ownerUlid;
     }
   }
   ```

   `src/aggregates/WorkspaceAggregateRoot.js`:

   ```js
   // A workspace. WorkspaceReactor opens one workspace for each new user (D-59). Each method returns
   // the aggregate. Thus the command handler calls the method and save() in one chain (D-52, D-142).
   import { AggregateRoot } from 'durable-events';
   import WorkspaceOpened from '#/events/WorkspaceOpened.js';

   export default class WorkspaceAggregateRoot extends AggregateRoot {
     ownerUlid = null;

     /** @returns {this} */
     open(ownerUlid) {
       // A second call of open() on the same workspace gets this error (D-41, D-52).
       if (this.ownerUlid !== null) {
         throw Object.assign(new Error('The workspace is open already.'), { code: 'DOMAIN_RULE' });
       }
       return this.recordThat(new WorkspaceOpened({ ownerUlid }));
     }

     // This method is the only place that changes the state (D-125).
     /** @param {import('durable-events').Recorded} event */
     applyEvents(event) {
       switch (true) {
         case event instanceof WorkspaceOpened:
           this.ownerUlid = event.ownerUlid;
           break;
       }
     }
   }
   ```

4. Add the pair of the follow-up command. In the handler, use the ULID of the event as the ULID of the new aggregate (D-59).
5. If `save()` in this handler throws a `ConcurrencyError` or an error with the code `AGGREGATE_FORGOTTEN`, return without an error. Then a second delivery of the event changes nothing (D-59).

   `src/commands/OpenWorkspace.js`:

   ```js
   // The command to open the workspace of a new user. WorkspaceReactor dispatches this command
   // (D-59).
   export default class OpenWorkspace {
     /** @param {{ workspaceUlid: string, ownerUlid: string }} fields */
     constructor({ workspaceUlid, ownerUlid }) {
       this.workspaceUlid = workspaceUlid;
       this.ownerUlid = ownerUlid;
     }
   }
   ```

   `src/commands/OpenWorkspaceHandler.js`:

   ```js
   // Starts a workspace. Then it calls open() and save() in one chain (D-22, D-142). The ULID of the
   // workspace is the ULID of the event of the reactor. Thus a second delivery of the event opens no
   // second workspace (D-59).
   import { ConcurrencyError } from 'durable-events';
   import WorkspaceAggregateRoot from '#/aggregates/WorkspaceAggregateRoot.js';

   export default class OpenWorkspaceHandler {
     /** @param {import('./OpenWorkspace.js').default} message */
     async handle({ workspaceUlid, ownerUlid }) {
       try {
         await WorkspaceAggregateRoot.start(workspaceUlid).open(ownerUlid).save();
       } catch (error) {
         // An earlier delivery opened the workspace already, or forget() erased it after that
         // delivery (D-59).
         if (error instanceof ConcurrencyError || error.code === 'AGGREGATE_FORGOTTEN') {
           return;
         }
         throw error;
       }
     }
   }
   ```

6. Make the reactor class `src/consumers/reactors/<Name>.js` (D-50, D-124). Obey these rules for a reactor:
   - Set `static replay = false` (D-57).
   - If the reactor does not use the event, return at once. The reactor gets the events of all aggregates.
   - Use only the event. Do not read a read model (D-124).
   - Wait for the command. Never dispatch a background command (D-59, D-71).
   - Give `event.meta.eventUlid` as the idempotency key, or as the ULID of the new aggregate (D-57, D-59).
   - If the command saves a new aggregate, catch its `ConsumerError`. Write `error.toJSON()` to the log. Then return (D-59, D-72).
   - Use the ULID of an event for one new aggregate only. For a second new aggregate, add a second reactor for an event of the first new aggregate (D-59).

   `src/consumers/reactors/WorkspaceReactor.js`:

   ```js
   // Dispatches OpenWorkspace for each new user. The consumer waits for the command (D-59). The
   // pattern is "A reactor that makes a new aggregate" of the durable-events README (D-59).
   import { command } from '@otar/zeg';
   import { ConsumerError, EventConsumer } from 'durable-events';
   import OpenWorkspace from '#/commands/OpenWorkspace.js';
   import UserRegistered from '#/events/UserRegistered.js';

   export default class WorkspaceReactor extends EventConsumer {
     // This reactor changes state. Thus replay() must not run it for the old users (D-57).
     static replay = false;

     /** @param {import('durable-events').Recorded} event */
     async handle(event) {
       if (!(event instanceof UserRegistered)) {
         return;
       }
       try {
         // One event, one workspace: a second delivery uses the same ULID (D-59).
         await command(
           new OpenWorkspace({
             workspaceUlid: event.meta.eventUlid,
             ownerUlid: event.meta.aggregateUlid,
           }),
         );
       } catch (error) {
         // The workspace is stored, but a consumer of the workspace failed. The next save() of the
         // workspace, or the cron trigger, delivers its events again. Thus the delivery of the user
         // continues. This log line is an exception to the rule of D-72.
         if (error instanceof ConsumerError) {
           console.error({ message: 'consumer failed', error: error.toJSON() });
           return;
         }
         throw error;
       }
     }
   }
   ```

7. Add the aggregate test of the new aggregate (D-86).

   `test/aggregates/WorkspaceAggregateRoot.test.js`:

   ```js
   import { ulid } from 'durable-events';
   import { describe, expect, it } from 'vitest';
   import WorkspaceAggregateRoot from '#/aggregates/WorkspaceAggregateRoot.js';
   import WorkspaceOpened from '#/events/WorkspaceOpened.js';

   describe('WorkspaceAggregateRoot', () => {
     it('records WorkspaceOpened for a new workspace', () => {
       const workspace = WorkspaceAggregateRoot.fromHistory(ulid(), []);
       const ownerUlid = ulid();

       expect(workspace.open(ownerUlid)).toBe(workspace);

       expect(workspace.unsavedEvents).toHaveLength(1);
       expect(workspace.unsavedEvents[0]).toBeInstanceOf(WorkspaceOpened);
       expect(workspace.ownerUlid).toBe(ownerUlid);
     });

     it('refuses to open a workspace two times', () => {
       const workspace = WorkspaceAggregateRoot.fromHistory(ulid(), [
         new WorkspaceOpened({ ownerUlid: ulid() }),
       ]);
       const ownerUlid = ulid();

       expect(() => workspace.open(ownerUlid)).toThrow(
         expect.objectContaining({ code: 'DOMAIN_RULE' }),
       );
     });
   });
   ```

8. Add the consumer test (D-86). Give the same event two times to `handle()`. Put the test with the real handlers before the `Zeg()` call (D-89).

   `test/consumers/reactors/WorkspaceReactor.test.js`:

   ```js
   import { Zeg } from '@otar/zeg';
   import { testEvent } from 'durable-events';
   import { describe, expect, it } from 'vitest';
   import WorkspaceAggregateRoot from '#/aggregates/WorkspaceAggregateRoot.js';
   import OpenWorkspace from '#/commands/OpenWorkspace.js';
   import WorkspaceReactor from '#/consumers/reactors/WorkspaceReactor.js';
   import UserRegistered from '#/events/UserRegistered.js';

   describe('WorkspaceReactor', () => {
     // This test uses the handlers of src/index.js. Thus it comes before the Zeg() call of the next
     // test (D-89).
     it('opens one workspace if the same event comes two times', async () => {
       const event = testEvent(new UserRegistered({ email: 'a@example.com' }));
       const reactor = new WorkspaceReactor();

       await reactor.handle(event);
       await reactor.handle(event);

       const workspace = await WorkspaceAggregateRoot.load(event.meta.eventUlid);
       expect(workspace.version).toBe(1);
       expect(workspace.ownerUlid).toBe(event.meta.aggregateUlid);
     });

     it('dispatches OpenWorkspace with the event ULID as the workspace ULID', async () => {
       // A fake handler puts each message into the array `sent`. This Zeg() call replaces the handlers
       // of src/index.js for the tests of this file (D-89).
       const sent = [];
       Zeg({
         commands: {
           './OpenWorkspace.js': { default: OpenWorkspace },
           './OpenWorkspaceHandler.js': {
             default: class {
               handle(message) {
                 sent.push(message);
               }
             },
           },
         },
       });
       const event = testEvent(new UserRegistered({ email: 'a@example.com' }));

       await new WorkspaceReactor().handle(event);

       expect(sent).toEqual([
         new OpenWorkspace({
           workspaceUlid: event.meta.eventUlid,
           ownerUlid: event.meta.aggregateUlid,
         }),
       ]);
     });
   });
   ```

9. If the consumer keeps data of an aggregate type that the project erases with `forget()`, add the method `forget()`. See [Erase personal data](erase-personal-data.md) (D-73).
10. If `src/index.js` has `scheduled()`, do not do this step. Else add the cron trigger and `scheduled()` again (D-79). Also add the text about the cron trigger in `README.md` again (D-110). The code of `wrangler.jsonc`, `src/index.js`, and `README.md` in this step is a copy of the kit code (D-79). Then add a cron test (D-86). This test is not the cron test of the kit. It only calls `scheduled()` and expects no stopped deliveries (D-79).

    `wrangler.jsonc`, before the block `durable_objects`:

    ```jsonc
    // The cron trigger delivers the stopped deliveries again (D-79).
    "triggers": {
      "crons": ["*/5 * * * *"],
    },
    ```

    `src/index.js`, the first comment:

    ```js
    // The Worker entry (D-120). It calls Zeg() and setupDurableEvents(), exports the Durable Object
    // classes, and handles the requests and the cron trigger.
    ```

    The import from `'durable-events'`:

    ```js
    import { ConsumerError, redeliver, setupDurableEvents, stats } from 'durable-events';
    ```

    In the default export, after the method `fetch()`:

    ```js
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
    ```

    `test/index.test.js`. This test does not make a stopped delivery. It makes sure that `scheduled()` runs without an error (D-79):

    ```js
    import { exports } from 'cloudflare:workers';
    import { stats } from 'durable-events';
    import { describe, expect, it } from 'vitest';

    // The type of exports.default has no method scheduled(). The JSDoc cast adds this method. Then the
    // type check passes (D-86). The test does not import src/index.js.
    const worker = /** @type {{ scheduled(): Promise<unknown> }} */ (
      /** @type {unknown} */ (exports.default)
    );

    describe('the Worker entry', () => {
      // Without consumers, redeliver() throws a USAGE error, and this test fails (D-79).
      it('runs the cron trigger', async () => {
        await worker.scheduled();

        expect((await stats()).stoppedDeliveries).toBe(0);
      });
    });
    ```

    `README.md`, section Architecture, after the list of Durable Object classes:

    ```md
    A cron trigger calls `scheduled()` every 5 minutes. `scheduled()` calls `redeliver()` for the stopped deliveries. If `stats()` shows stopped deliveries, `scheduled()` writes a warning (D-79).
    ```

    In the section Architecture, in the paragraph about the consumers, the sentence:

    ```md
    Then the next `save()` of the aggregate or the cron trigger delivers the events again.
    ```

    In the section Folder layout, the line of `index.js`:

    ```text
      index.js            the Worker entry: Zeg(), setupDurableEvents(), exports, fetch(), scheduled()
    ```

    In the section Admin calls, at the end of the first list:

    ```md
    - `scheduled()` in `src/index.js` already calls `redeliver()` and `stats()` (D-79).
    ```

    In the section Staging environment, the end of the last sentence of step 1:

    ```md
    for example `exports`, `triggers`, and `observability`.
    ```

11. If the section Architecture of `README.md` shows the event of the consumer, add the consumer to the flow (D-110). Do not change the flow in [Jobs of the libraries](../../AGENTS.md#jobs-of-the-libraries) of `AGENTS.md`. It shows the example as a pattern (D-116).

    `README.md`, section Architecture, in the flow `POST /api/users`, after the last line of a consumer:

    ```text
                reactors/WorkspaceReactor     -> command(new OpenWorkspace({ ... }))
    ```

12. Run `npm run fix` (D-82).
13. Run `npm run check`.
