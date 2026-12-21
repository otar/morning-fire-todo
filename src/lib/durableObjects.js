// The helpers that get a stub of a read model or of a store (D-62, D-143). Each call gets a new
// stub, because a stub keeps the error of a failed start (fact 13). Without a name, the stub is of
// the instance 'global'. A caller gives a name only for a read model with one instance for each
// key. Each event of the projection and each query message of such a read model must contain the
// key (D-143).

// Returns a new stub of an instance of a read-model class, for example
// readModel(env.USERS_READ_MODEL). Only the query handlers and the projections use a read-model
// binding (D-21, D-23, D-129).
/**
 * @template {Rpc.DurableObjectBranded | undefined} T
 * @param {DurableObjectNamespace<T>} namespace
 * @param {string} [name]
 * @returns {DurableObjectStub<T>}
 */
export function readModel(namespace, name = 'global') {
  return namespace.getByName(name);
}

// Returns a new stub of an instance of a store, for example store(env.AUTH_STORE). Only the command
// handlers and the authentication guard use the binding of a store (D-137).
/**
 * @template {Rpc.DurableObjectBranded | undefined} T
 * @param {DurableObjectNamespace<T>} namespace
 * @param {string} [name]
 * @returns {DurableObjectStub<T>}
 */
export function store(namespace, name = 'global') {
  return namespace.getByName(name);
}
