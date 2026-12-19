# Add an event

An event records one change of an aggregate. The class name and the fields are stored data (D-50, D-51). The example adds the event `UserNameChanged` to the user.

1. Give the event a name with a noun and the past tense (D-50).
2. Make the file `src/events/<Name>.js`. Give the class the name of the file (D-120). If the event has fields, give the constructor one object parameter (D-38).

   `src/events/UserNameChanged.js`:

   ```js
   // A user changed the name. The class name is stored data. To rename the class, add the old name to
   // `static formerNames` (D-50). The constructor has one parameter: an object with named fields (D-38).
   export default class UserNameChanged {
     /** @param {{ name: string }} fields */
     constructor({ name }) {
       this.name = name;
     }
   }
   ```

3. If the event has no fields, give the class no constructor, for example `export default class UserDeactivated {}` (D-38). Make the event with `new UserDeactivated()`.
4. Use only JSON values in the fields. Do not use the field names `meta` and `constructor` (D-51).
5. Do not put a check or a default value into the constructor. durable-events does not run the constructor of a stored event (D-51).
6. In the aggregate class, import the event. Add a field for the state. Add a case to `applyEvents()` (D-125).

   `src/aggregates/UserAggregateRoot.js`, after the import of `UserEmailChanged`:

   ```js
   import UserNameChanged from '#/events/UserNameChanged.js';
   ```

   After the field `email = null;`:

   ```js
   name = null;
   ```

   In `applyEvents()`, after the `break;` of the case group of `UserRegistered` and `UserEmailChanged`:

   ```js
   case event instanceof UserNameChanged:
     this.name = event.name;
     break;
   ```

7. In the aggregate test, import the event. Add a test that applies the event (D-86).

   `test/aggregates/UserAggregateRoot.test.js`, after the import of `UserEmailChanged`:

   ```js
   import UserNameChanged from '#/events/UserNameChanged.js';
   ```

   At the end of `describe()`:

   ```js
   it('applies UserNameChanged', () => {
     const user = UserAggregateRoot.fromHistory(ulid(), [
       new UserRegistered({ email: 'a@example.com' }),
       new UserNameChanged({ name: 'Ada' }),
     ]);

     expect(user.name).toBe('Ada');
   });
   ```

8. If a projection keeps the data of the event, add a case for the event to the projection (D-56). If the read model has no column for the data, do [Add a column for a new state](add-a-migration.md#add-a-column-for-a-new-state).
9. If a read model gives the `ETag`, make sure that the projection writes the version of the event. See [Guard against lost updates](guard-against-lost-updates.md) (D-73).
10. If the project is in production, make one change with only the new event class. Tell the person to deploy this change before the change that records the event (D-91).
11. Run `npm run fix` (D-82).
12. Run `npm run check`.
