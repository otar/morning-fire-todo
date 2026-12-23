# Change an event

The stored events do not change. durable-events runs the upcasters of an event class each time it reads a stored event: in `load()`, in a delivery, and in `replay()` (D-73).

The current version of an event class is the number of its upcasters plus 1. The event store keeps this version with each event. For a stored event, the library runs only the upcasters after its stored version.

The example renames the event `UserNameChanged` to `UserDisplayNameChanged`. It also renames the field `name` to `displayName`. The example applies after the recipes [Add an event](add-an-event.md) and [Add a command](add-a-command.md). It also applies after the part [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state) of the recipe [Add a migration](add-a-migration.md). To change an event that the kit has, replace the names of the example with your names.

1. If the event gets a new name, rename the file with `git mv`, for example `git mv src/events/UserNameChanged.js src/events/UserDisplayNameChanged.js`. If git does not track the file, use `mv`. Examples are a new file that is not in a commit, and a project that is not a git repository.
2. Give the class the new name of the file (D-120). Add the old class name to `static formerNames` (D-50). Then the stored events with the old name load as the renamed class.
3. If the fields change, add an upcaster at the end of `static upcasters` (D-73). An upcaster changes a stored payload by one version.
4. In an upcaster, put `...payload` last. Then a field that the stored event already has keeps its stored value.
5. Make each upcaster synchronous. Make it return a plain object with JSON values.
6. Do not remove or reorder an upcaster. Do not remove an event class that has stored events.
7. For a new field, use an upcaster to give a value to the old events. Do not use a default value in the constructor (D-51).
8. If the old events cannot give the value of a new field, give `null` in the upcaster. Then give the field the JSDoc type `string | null`. If `null` changes the meaning of the data, ask the person.

   `src/events/UserDisplayNameChanged.js`:

   ```js
   // A user changed the display name. The class name is stored data. The old name of the class is in
   // `static formerNames` (D-50). The constructor has one parameter: an object with named fields
   // (D-38).
   export default class UserDisplayNameChanged {
     // The stored events with the old class name load as this class (D-50).
     static formerNames = ['UserNameChanged'];

     // Each function changes a stored payload by one version. Add new functions only at the end. Do
     // not remove or reorder them (D-73).
     /** @type {((payload: Record<string, unknown>) => Record<string, unknown>)[]} */
     static upcasters = [
       // Version 1 to 2: the field name is now displayName (D-73).
       ({ name, ...payload }) => ({ displayName: name, ...payload }),
     ];

     /** @param {{ displayName: string }} fields */
     constructor({ displayName }) {
       this.displayName = displayName;
     }
   }
   ```

9. Search `src/`, `test/`, `README.md`, and `docs/decisions.md` for the old class name, for example with `grep -rn --exclude-dir=lint-fixtures UserNameChanged src test README.md docs/decisions.md`. Change each place that you find, also in the comments. In these places, keep the old name only in `static formerNames`. Do not change the recipe files in `docs/recipes/` (D-116). Do not change the self-test files in `test/lint-fixtures/` (D-129).
10. If the event gets a new field, give the field in each place that makes the event:
    - the aggregate method
    - each test that calls the constructor.
11. Change the aggregates and the consumers that use the event to the new shape.

    `src/aggregates/UserAggregateRoot.js`, the import that replaces the import of `UserNameChanged`. Keep the import aliases in alphabetical order (D-127). Thus put this import before the import of `UserEmailChanged`:

    ```js
    import UserDisplayNameChanged from '#/events/UserDisplayNameChanged.js';
    ```

    In `changeName()`, the call of `recordThat()`. The method still returns the aggregate (D-52, D-138):

    ```js
    return this.recordThat(new UserDisplayNameChanged({ displayName: name }));
    ```

    In `applyEvents()`, the case that replaces the case of `UserNameChanged`:

    ```js
    case event instanceof UserDisplayNameChanged:
      this.name = event.displayName;
      break;
    ```

    `src/commands/ChangeUserNameHandler.js`, the comment:

    ```js
    // Loads a user. Then it calls changeName() and save() in one chain. The user records
    // UserDisplayNameChanged (D-22, D-138). The handler returns nothing (D-29).
    ```

    `src/consumers/projections/UsersProjection.js`, the import that replaces the import of `UserNameChanged`. Keep the import aliases in alphabetical order (D-127). Thus put this import before the import of `UserEmailChanged`:

    ```js
    import UserDisplayNameChanged from '#/events/UserDisplayNameChanged.js';
    ```

    In `handle()`, the case that replaces the case of `UserNameChanged`. The case gets the stub with `readModel()` of `src/lib/durableObjects.js` (D-62, D-139):

    ```js
    case event instanceof UserDisplayNameChanged:
      await readModel(env.USERS_READ_MODEL).putUserName({
        ulid: event.meta.aggregateUlid,
        name: event.displayName,
        version: event.meta.version,
      });
      break;
    ```

12. In the tests, use the new class name and the new fields. Change `test/aggregates/UserAggregateRoot.test.js` and `test/consumers/projections/UsersProjection.test.js`. Import `UserDisplayNameChanged`. Use `new UserDisplayNameChanged({ displayName: 'Ada' })`. Also change the names of the tests that name the event.

    `test/aggregates/UserAggregateRoot.test.js`, the import that replaces the import of `UserNameChanged`. Keep the import aliases in alphabetical order (D-127). Thus put this import before the import of `UserEmailChanged`:

    ```js
    import UserDisplayNameChanged from '#/events/UserDisplayNameChanged.js';
    ```

    The two tests that name the event:

    ```js
    it('applies UserDisplayNameChanged', () => {
      const user = UserAggregateRoot.fromHistory(ulid(), [
        new UserRegistered({ email: 'a@example.com' }),
        new UserDisplayNameChanged({ displayName: 'Ada' }),
      ]);

      expect(user.name).toBe('Ada');
    });

    it('records UserDisplayNameChanged for a new name', () => {
      const user = UserAggregateRoot.fromHistory(ulid(), [
        new UserRegistered({ email: 'a@example.com' }),
      ]);

      expect(user.changeName('Ada')).toBe(user);

      expect(user.unsavedEvents).toHaveLength(1);
      expect(user.unsavedEvents[0]).toBeInstanceOf(UserDisplayNameChanged);
      expect(user.name).toBe('Ada');
    });
    ```

    In the test "records nothing for the same name":

    ```js
    new UserDisplayNameChanged({ displayName: 'Ada' }),
    ```

    `test/consumers/projections/UsersProjection.test.js`, the import that replaces the import of `UserNameChanged`. Keep the import aliases in alphabetical order (D-127). Thus put this import before the import of `UserEmailChanged`:

    ```js
    import UserDisplayNameChanged from '#/events/UserDisplayNameChanged.js';
    ```

    In the test "keeps the newer name if the same event or an older event comes again":

    ```js
    const named = testEvent(new UserDisplayNameChanged({ displayName: 'Bob' }), {
      aggregateUlid,
      version: 3,
    });
    ```

    ```js
    await projection.handle(
      testEvent(new UserDisplayNameChanged({ displayName: 'Ada' }), { aggregateUlid, version: 2 }),
    );
    ```

13. Add a test of each new upcaster. Give it a payload of the old version and a payload of the new version.

    `test/events/UserDisplayNameChanged.test.js`:

    ```js
    import { describe, expect, it } from 'vitest';
    import UserDisplayNameChanged from '#/events/UserDisplayNameChanged.js';

    describe('UserDisplayNameChanged', () => {
      const [toVersion2] = UserDisplayNameChanged.upcasters;

      it('changes the field name of a version 1 payload to displayName', () => {
        expect(toVersion2({ name: 'Ada' })).toEqual({ displayName: 'Ada' });
      });

      it('keeps a payload that has the new fields already', () => {
        expect(toVersion2({ displayName: 'Ada' })).toEqual({ displayName: 'Ada' });
      });
    });
    ```

14. If the project is in production, tell the person not to roll back past the deploy of this change. This rule starts when the new code stores an event. Old code cannot load the new events. See [Rollbacks](../../AGENTS.md#rollbacks).
15. Run `npm run fix` (D-82).
16. Run `npm run check`.
