# Add a command

A command changes one aggregate (D-22). The example adds the command `ChangeUserName`. The user records the event `UserNameChanged` of the recipe [Add an event](add-an-event.md).

1. If the aggregate has no event for the change, first do the recipe [Add an event](add-an-event.md).
2. Give the command a name with an imperative verb and a noun (D-50).
3. Make the message class `src/commands/<Name>.js` (D-33, D-39).

   `src/commands/ChangeUserName.js`:

   ```js
   // The command to change the name of a user. The controller validated the name (D-30). The
   // controller did not examine userUlid. load() refuses a value that is not a ULID (D-35).
   export default class ChangeUserName {
     /** @param {{ userUlid: string, name: string }} fields */
     constructor({ userUlid, name }) {
       this.userUlid = userUlid;
       this.name = name;
     }
   }
   ```

4. Make the handler class `src/commands/<Name>Handler.js` in the same folder (D-121). In the handler, load one aggregate in a separate statement. Then call one method of the aggregate and `save()` in one chain (D-22, D-138).

   `src/commands/ChangeUserNameHandler.js`:

   ```js
   // Loads a user. Then it calls changeName() and save() in one chain. The user records
   // UserNameChanged (D-22, D-138). The handler returns nothing (D-29).
   import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

   export default class ChangeUserNameHandler {
     /** @param {import('./ChangeUserName.js').default} message */
     async handle({ userUlid, name }) {
       const user = await UserAggregateRoot.load(userUlid);
       await user.changeName(name).save();
     }
   }
   ```

5. Add the method of the command to the aggregate class. The method returns the aggregate. Give it the JSDoc `@returns {this}` (D-138). In the method, first make sure that the rules of the domain permit the change (D-52). Obey these rules in this order:
   - If the method needs a stored aggregate and `version` is 0, throw an Error with the code `NOT_FOUND` (D-52).
   - If a state of the aggregate forbids the method, throw an Error with the code `DOMAIN_RULE` (D-41, D-52).
   - If the method makes no change, return `this` at once, and record nothing (D-52, D-138).
   - Then return `this.recordThat(...)`. `recordThat()` returns the aggregate (D-52, D-138).

   `src/aggregates/UserAggregateRoot.js`, with the parts of [Add an event](add-an-event.md) and the new method `changeName()`:

   ```js
   // The example aggregate: one user. Each method that a command handler calls returns the aggregate.
   // Thus the handler calls the method and save() in one chain (D-52, D-138).
   import { AggregateRoot } from 'durable-events';
   import UserEmailChanged from '#/events/UserEmailChanged.js';
   import UserNameChanged from '#/events/UserNameChanged.js';
   import UserRegistered from '#/events/UserRegistered.js';

   export default class UserAggregateRoot extends AggregateRoot {
     email = null;
     name = null;

     /** @returns {this} */
     register(email) {
       // The create flow uses start(). Thus the create flow does not get this error. A call of
       // register() on a registered user gets this error (D-52).
       if (this.email !== null) {
         throw Object.assign(new Error('The user exists already.'), { code: 'DOMAIN_RULE' });
       }
       return this.recordThat(new UserRegistered({ email }));
     }

     /** @returns {this} */
     changeEmail(email) {
       // The getter `version` of AggregateRoot is 0 if the event store has no events for this ULID.
       if (this.version === 0) {
         throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });
       }
       // The same email address: the method records nothing, and it returns the aggregate. Then
       // save() stores no event, and the consumers do not run (D-52, D-138).
       if (email === this.email) {
         return this;
       }
       return this.recordThat(new UserEmailChanged({ email }));
     }

     /** @returns {this} */
     changeName(name) {
       // The getter `version` of AggregateRoot is 0 if the event store has no events for this ULID.
       if (this.version === 0) {
         throw Object.assign(new Error('The user does not exist.'), { code: 'NOT_FOUND' });
       }
       // The same name: the method records nothing, and it returns the aggregate. Then save() stores
       // no event (D-52, D-138).
       if (name === this.name) {
         return this;
       }
       return this.recordThat(new UserNameChanged({ name }));
     }

     // This method is the only place that changes the state. It runs when the aggregate records an
     // event, and for each stored event when durable-events loads the aggregate. A switch on
     // `instanceof` gives each case the type of its event class.
     /** @param {import('durable-events').Recorded} event */
     applyEvents(event) {
       switch (true) {
         case event instanceof UserRegistered:
         case event instanceof UserEmailChanged:
           this.email = event.email;
           break;
         case event instanceof UserNameChanged:
           this.name = event.name;
           break;
       }
     }
   }
   ```

6. In the aggregate test, add one test for each result of the method (D-86). Start each test with `fromHistory()`. Make sure that the method returns the aggregate (D-138).

   `test/aggregates/UserAggregateRoot.test.js`, at the end of `describe()`:

   ```js
   it('records UserNameChanged for a new name', () => {
     const user = UserAggregateRoot.fromHistory(ulid(), [
       new UserRegistered({ email: 'a@example.com' }),
     ]);

     expect(user.changeName('Ada')).toBe(user);

     expect(user.unsavedEvents).toHaveLength(1);
     expect(user.unsavedEvents[0]).toBeInstanceOf(UserNameChanged);
     expect(user.name).toBe('Ada');
   });

   it('records nothing for the same name', () => {
     const user = UserAggregateRoot.fromHistory(ulid(), [
       new UserRegistered({ email: 'a@example.com' }),
       new UserNameChanged({ name: 'Ada' }),
     ]);

     expect(user.changeName('Ada')).toBe(user);

     expect(user.unsavedEvents).toEqual([]);
   });

   it('refuses to change the name of an unknown user', () => {
     const user = UserAggregateRoot.fromHistory(ulid(), []);

     expect(() => user.changeName('Ada')).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
   });
   ```

7. If an end user sends the command, do the recipe [Add a route](add-a-route.md).
8. Run `npm run fix` (D-82).
9. Run `npm run check`.

For an outside effect, for example an email, write a command handler that uses no aggregate (D-22). `SendWelcomeEmailHandler` is the example (D-58). Its log line has the ULID and the idempotency key, but not the email address (D-28).

## Create an aggregate

The handler of a command that makes a new aggregate calls `start()`, not `load()` (D-22). The controller makes the ULID of the new aggregate (D-34). The kit has no protection against a repeated create request. A repeated create request makes a second aggregate with a new ULID (D-36). The kit code of the user is the example: `RegisterUser`, `RegisterUserHandler`, and the method `register()`. The code of this part is a copy of this kit code. Thus the code stays in this recipe file after [Remove the example](remove-the-example.md) (D-112).

1. Make the message class. Give it the ULID of the new aggregate and the data of the aggregate (D-33, D-34).

   `src/commands/RegisterUser.js`:

   ```js
   // The command to register a new user. The controller validated the fields (D-30).
   export default class RegisterUser {
     /** @param {{ userUlid: string, email: string }} fields */
     constructor({ userUlid, email }) {
       this.userUlid = userUlid;
       this.email = email;
     }
   }
   ```

2. Make the handler class. Call `start()`, the method of the aggregate, and `save()` in one chain (D-22, D-138).

   `src/commands/RegisterUserHandler.js`:

   ```js
   // Starts a user. Then it calls register() and save() in one chain. The user records
   // UserRegistered (D-22, D-138). The controller makes a new ULID for each request (D-34, D-36). The
   // handler returns nothing (D-29).
   import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';

   export default class RegisterUserHandler {
     /** @param {import('./RegisterUser.js').default} message */
     async handle({ userUlid, email }) {
       await UserAggregateRoot.start(userUlid).register(email).save();
     }
   }
   ```

3. Do not add retry code to the handler. The handler only calls `start()`, the method of the aggregate, and `save()` (D-36).
4. If the project must not make a second aggregate for a repeated create request, ask the person (D-36). The durable-events README gives a pattern for this case in the section "A create request that comes again". ([README][de-create], [GitHub][de-create-gh])
5. In the aggregate method, throw an Error with the code `DOMAIN_RULE` for a second call on a stored aggregate (D-41, D-52). The method `register()` in step 5 of [Add a command](#add-a-command) is the example.
6. In the aggregate test, add a test for a new aggregate and a test for a second call (D-86).

   `test/aggregates/UserAggregateRoot.test.js`, in `describe()`:

   ```js
   it('records UserRegistered for a new user', () => {
     const user = UserAggregateRoot.fromHistory(ulid(), []);

     expect(user.register('a@example.com')).toBe(user);

     expect(user.unsavedEvents).toHaveLength(1);
     expect(user.unsavedEvents[0]).toBeInstanceOf(UserRegistered);
     expect(user.email).toBe('a@example.com');
   });

   it('refuses a second registration', () => {
     const user = UserAggregateRoot.fromHistory(ulid(), [
       new UserRegistered({ email: 'a@example.com' }),
     ]);

     expect(() => user.register('b@example.com')).toThrow(
       expect.objectContaining({ code: 'DOMAIN_RULE' }),
     );
   });
   ```

7. To add the create route, do the part [Create an aggregate with a route](add-a-route.md#create-an-aggregate-with-a-route). Its controller makes the ULID of the new aggregate (D-34). Its route tests send the create request through the Worker (D-86).

[de-create]: ../../node_modules/durable-events/README.md#a-create-request-that-comes-again
[de-create-gh]: https://github.com/otar/durable-events/blob/f894881c2b5385a63cd171fca4cbe9d57f0a82a0/README.md#a-create-request-that-comes-again
