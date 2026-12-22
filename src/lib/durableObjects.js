// The helpers that get a stub of a read model or of a store (D-62, D-139). Each call gets a new
// stub, because a stub keeps the error of a failed start (fact 13). Both helpers get the name of the
// instance from the table NAMES.

// The read models and the stores with one instance for each key. An entry gives the name of the
// instance from the key of the caller. A binding without an entry has the instance 'global'. To add
// an entry, import env from 'cloudflare:workers'. The section "Keys of read models and stores" of
// AGENTS.md gives the rules for a key (D-137, D-139).
/** @type {[unknown, (key: any) => string | undefined][]} */
const ENTRIES = [
  // A read model with one instance for each owner. The call is
  // readModel(env.WORKSPACES_READ_MODEL, { ownerUlid }).
  // [env.WORKSPACES_READ_MODEL, ({ ownerUlid }) => ownerUlid],

  // A store with one instance for each user. The call is store(env.ACCOUNTS_STORE, { userUlid }).
  // [env.ACCOUNTS_STORE, ({ userUlid }) => userUlid],
];

// The table of the entries. The array has the JSDoc type, because tsc refuses entries for different
// classes in a typed Map (D-139, fact 41).
const NAMES = new Map(ENTRIES);

// Returns a new stub. The table NAMES gives the name of the instance. An error of this function has
// no error code. Thus the response gets status 500 (D-43).
function stub(namespace, key) {
  const nameOf = NAMES.get(namespace);
  if (!nameOf) {
    if (key) {
      throw new Error(
        'The caller gives a key, but NAMES has no entry for this read model or store.',
      );
    }
    return namespace.getByName('global');
  }
  const name = nameOf(key ?? {});
  if (!name) {
    throw new Error('The key of this read model or store is missing or not complete.');
  }
  return namespace.getByName(name);
}

// Returns a new stub of an instance of a read-model class, for example
// readModel(env.USERS_READ_MODEL). Only the query handlers, the projections, and the table NAMES use
// a read-model binding (D-21, D-23, D-129, D-139).
/**
 * @template {Rpc.DurableObjectBranded | undefined} T
 * @param {DurableObjectNamespace<T>} namespace
 * @param {object} [key]
 * @returns {DurableObjectStub<T>}
 */
export function readModel(namespace, key) {
  return stub(namespace, key);
}

// Returns a new stub of an instance of a store, for example store(env.ACCOUNTS_STORE). Only the
// command handlers, the authentication guard of a project, and the table NAMES use the binding of a
// store (D-135, D-137, D-139).
/**
 * @template {Rpc.DurableObjectBranded | undefined} T
 * @param {DurableObjectNamespace<T>} namespace
 * @param {object} [key]
 * @returns {DurableObjectStub<T>}
 */
export function store(namespace, key) {
  return stub(namespace, key);
}
