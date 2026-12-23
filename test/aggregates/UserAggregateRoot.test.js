import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
import UserRegistered from '#/events/UserRegistered.js';

// Each test has three parts: the earlier events, a call of an aggregate method, and the expected
// events or the expected error (D-86).
describe('UserAggregateRoot', () => {
  it('records UserRegistered for a new user', () => {
    const user = UserAggregateRoot.fromHistory(ulid(), []);

    // The method returns the aggregate. The handler chains save() after the method (D-138).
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
});
