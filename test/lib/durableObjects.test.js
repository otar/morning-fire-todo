import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { readModel, store } from '#/lib/durableObjects.js';

// The tests use only the binding of the event store, because each project has this binding (D-61).
// They only make stubs. They call no method of the event store (D-54).
const atModuleLevel = env.EVENT_STORE;

describe.each([
  { name: 'readModel()', helper: readModel },
  { name: 'store()', helper: store },
])('$name', ({ helper }) => {
  it("returns a stub of the instance 'global' without a key", () => {
    const stub = helper(env.EVENT_STORE);

    expect(stub.id.equals(env.EVENT_STORE.idFromName('global'))).toBe(true);
  });

  it('throws an error for a key without an entry in NAMES', () => {
    expect(() => helper(env.EVENT_STORE, { userUlid: 'x' })).toThrow(
      'The caller gives a key, but NAMES has no entry for this read model or store.',
    );
  });
});

describe('the table NAMES', () => {
  // NAMES compares the binding objects. Thus each access of env.NAME must give the same object
  // (D-139, fact 38 of docs/decisions.md).
  it('gets the same binding object at module level and in a later access', () => {
    expect(env.EVENT_STORE === atModuleLevel).toBe(true);
  });
});
