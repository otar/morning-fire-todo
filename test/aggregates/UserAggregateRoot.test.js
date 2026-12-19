import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import UserAggregateRoot from '#/aggregates/UserAggregateRoot.js';
import UserEmailChanged from '#/events/UserEmailChanged.js';
import UserRegistered from '#/events/UserRegistered.js';

// Each test has three parts: the earlier events, a call of an aggregate method, and the expected
// events or the expected error (D-86).
describe('UserAggregateRoot', () => {
  it('records UserRegistered for a new user', () => {
    const user = UserAggregateRoot.fromHistory(ulid(), []);

    user.register('a@example.com');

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

  it('records UserEmailChanged for a new email address', () => {
    const user = UserAggregateRoot.fromHistory(ulid(), [
      new UserRegistered({ email: 'a@example.com' }),
    ]);

    user.changeEmail('b@example.com');

    expect(user.unsavedEvents).toHaveLength(1);
    expect(user.unsavedEvents[0]).toBeInstanceOf(UserEmailChanged);
    expect(user.email).toBe('b@example.com');
  });

  it('records nothing for the same email address', () => {
    const user = UserAggregateRoot.fromHistory(ulid(), [
      new UserRegistered({ email: 'a@example.com' }),
    ]);

    user.changeEmail('a@example.com');

    expect(user.unsavedEvents).toEqual([]);
  });

  it('refuses to change the email address of an unknown user', () => {
    const user = UserAggregateRoot.fromHistory(ulid(), []);

    expect(() => user.changeEmail('a@example.com')).toThrow(
      expect.objectContaining({ code: 'NOT_FOUND' }),
    );
  });
});
