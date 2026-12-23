// The names of the routes, and the URL helpers that use these names (D-121, D-141). A routes file
// gives each route its name and its path with named(). The controllers and the views use the name.
// Thus the code of src/ contains the path of each route only one time.

// The path of each route. This map contains no data of a request (D-26). It is empty until
// src/http/router.js runs. Thus only a function calls route() and redirect(), not the start of a
// module (D-141).
const paths = new Map();

// Gives a name to the path of a route, and returns the path for the router (D-47). The name of an API
// route starts with "api.". Its path has no /api, because the API router has the base path /api
// (D-40, D-50). In vite dev, this file does not run again after a change of a routes file. Thus the
// map keeps the names of the earlier run, and an equal name is not an error there.
/**
 * @param {string} name
 * @param {string} path
 * @returns {string}
 */
export function named(name, path) {
  if (paths.has(name) && !import.meta.hot) {
    throw new Error(`Two routes have the name ${name}.`);
  }
  paths.set(name, path);
  return path;
}

// Returns the URL of a route, without the origin. For example, route('users.show', { ulid }) gives
// /users/<ULID>. `params` contains the values of the path, and `query` contains the fields of the
// query string. A mistake in an argument throws an error with no error code. Thus the response gets
// status 500 (D-43). The type check does not find a wrong name.
/**
 * @param {string} name
 * @param {Record<string, string>} [params]
 * @param {Record<string, string | number | boolean>} [query]
 * @returns {string}
 */
export function route(name, params = {}, query = {}) {
  if (!paths.has(name)) {
    throw new Error(`No route has the name ${name}.`);
  }
  const unknown = new Set(Object.keys(params));
  const path = paths.get(name).replace(/:(\w+)/g, (match, key) => {
    if (!params[key]) {
      throw new Error(`The route ${name} needs the parameter ${key}.`);
    }
    unknown.delete(key);
    return encodeURIComponent(params[key]);
  });
  if (unknown.size > 0) {
    throw new Error(
      `The path of the route ${name} has no parameter ${[...unknown].join(', ')}. Give the fields of the query string in the third argument.`,
    );
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (!['string', 'number', 'boolean'].includes(typeof value)) {
      throw new Error(
        `The query field ${key} of the route ${name} needs a string, a number, or a boolean.`,
      );
    }
    search.set(key, String(value));
  }
  const base = name.startsWith('api.') ? '/api' : '';
  return `${base}${path}${search.size > 0 ? `?${search}` : ''}`;
}

// Returns a response with status 303 See Other. The browser then gets the page of the route with the
// method GET (D-136). The first three arguments are the arguments of route(). `headers` contains
// more headers, for example Set-Cookie.
/**
 * @param {string} name
 * @param {Record<string, string>} [params]
 * @param {Record<string, string | number | boolean>} [query]
 * @param {Record<string, string>} [headers]
 * @returns {Response}
 */
export function redirect(name, params = {}, query = {}, headers = {}) {
  return new Response(null, {
    status: 303,
    headers: { location: route(name, params, query), ...headers },
  });
}
