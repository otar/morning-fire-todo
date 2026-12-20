// The configuration of the routers (D-40). This file contains no route. The API routes are in
// routes/api.js, and the web routes are in routes/web.js (D-47).
import { ConcurrencyError, ConsumerError } from 'durable-events';
import { Router } from 'itty-router';
import { ZodError } from 'zod';
import { authenticationGuard } from '#/http/guards/authentication.js';
import { apiRoutes } from '#/http/routes/api.js';
import { webRoutes } from '#/http/routes/web.js';
import { html, htmlPage, layout, redirect } from '#/lib/html.js';

const TITLES = {
  202: 'Accepted',
  400: 'Bad Request',
  401: 'Unauthorized',
  404: 'Not Found',
  409: 'Conflict',
  410: 'Gone',
  413: 'Content Too Large',
  500: 'Internal Server Error',
};

// Returns the status, the code, and the detail of an error (D-43). The API router and the web
// router use this function. Thus an error gets the same status in JSON and in HTML. This function
// writes only an error with status 500 to the log. The other errors are expected results of a
// request, for example input that is not valid (D-72).
function describeError(error) {
  if (error instanceof ZodError) {
    return {
      status: 400,
      code: 'VALIDATION',
      detail: 'The request is not valid.',
      extra: { errors: error.issues.map(({ path, code, message }) => ({ path, code, message })) },
    };
  }
  if (error instanceof ConcurrencyError) {
    return {
      status: 409,
      code: 'CONCURRENCY',
      detail: 'Another request changed the resource first.',
    };
  }
  switch (error?.code) {
    // The two error codes of the kit (D-41). The detail is the text of the error.
    case 'NOT_FOUND':
      return { status: 404, code: 'NOT_FOUND', detail: error.message };
    case 'DOMAIN_RULE':
      return { status: 409, code: 'DOMAIN_RULE', detail: error.message };
    // The two error codes of the authentication (D-138). The detail is the text of the error.
    case 'UNAUTHENTICATED':
      return { status: 401, code: 'UNAUTHENTICATED', detail: error.message };
    case 'INVALID_CREDENTIALS':
      return { status: 401, code: 'INVALID_CREDENTIALS', detail: error.message };
    case 'INVALID_ULID':
    case 'AGGREGATE_TYPE_MISMATCH':
      return { status: 404, code: 'NOT_FOUND', detail: 'The resource does not exist.' };
    case 'AGGREGATE_FORGOTTEN':
      return { status: 410, code: 'GONE', detail: 'The data of the resource is erased.' };
    case 'PAYLOAD_TOO_LARGE':
      return { status: 413, code: 'PAYLOAD_TOO_LARGE', detail: 'The request is too large.' };
  }
  // JSON.stringify() of an Error gives "{}". With the list of the fields, the log line contains
  // these fields of the error and of each cause (D-72).
  console.error({
    message: 'request failed',
    error: JSON.parse(JSON.stringify(error ?? null, ['name', 'message', 'code', 'stack', 'cause'])),
  });
  return { status: 500, code: 'INTERNAL', detail: 'An internal error occurred.' };
}

// Returns a problem response (D-42). `extra` contains more members, for example `errors`.
export function problem(status, code, detail, extra = {}) {
  return Response.json(
    { type: 'about:blank', title: TITLES[status], status, detail, code, ...extra },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );
}

// Returns the 404 problem response for a request that no API route handles (D-40).
export function notFound() {
  return problem(404, 'NOT_FOUND', 'No route handles this request.');
}

// Writes a ConsumerError to the log, without payloads (D-44, D-72).
function logConsumerError(error) {
  console.error({ message: 'consumer failed', error: error.toJSON() });
}

// Changes an error into a problem response for the API router (D-42, D-43). After a ConsumerError,
// the event store contains the events. Thus the response is not a problem response. It gets status
// 202 and the ULID of the aggregate (D-44). A 401 response gets the header WWW-Authenticate. RFC
// 9110 requires it (D-138).
export function toProblem(error) {
  if (error instanceof ConsumerError) {
    logConsumerError(error);
    return Response.json({ ulid: error.aggregateUlid }, { status: 202 });
  }
  const { status, code, detail, extra } = describeError(error);
  const response = problem(status, code, detail, extra);
  if (status === 401) {
    response.headers.set('www-authenticate', 'Bearer');
  }
  return response;
}

// Returns an error page: a small HTML page with the status, in the layout (D-42, D-139). `user` is
// the user of the request, or null. For status 400, the page gives the fields that are not valid.
function errorPage(status, detail, user, errors = []) {
  const title = `${status} ${TITLES[status]}`;
  return htmlPage(
    title,
    layout(
      user,
      html`<h1>${title}</h1>
        <p>${detail}</p>
        ${
          errors.length > 0 &&
          html`<ul>
            ${errors.map(({ path, message }) => html`<li>${path.join('.')}: ${message}</li>`)}
          </ul>`
        }`,
    ),
    status,
  );
}

// Returns the 404 error page for a request that no web route handles (D-40).
function notFoundPage(request) {
  return errorPage(404, 'No route handles this request.', request?.user ?? null);
}

// Changes an error into an error page for the web router (D-42, D-43). After a ConsumerError, the
// page gets status 202 (D-44). A request without a valid session goes to the page to log in, with
// status 303 (D-138). The router gives the request as the second argument.
export function toErrorPage(error, request = undefined) {
  if (error instanceof ConsumerError) {
    logConsumerError(error);
    return errorPage(202, 'The change is stored. A later step failed.', request?.user ?? null);
  }
  if (error?.code === 'UNAUTHENTICATED') {
    return redirect('/login');
  }
  const { status, detail, extra } = describeError(error);
  return errorPage(status, detail, request?.user ?? null, extra?.errors);
}

// The API router: the routes under /api. Each error gets a problem response. A ConsumerError gets
// status 202 with the body { ulid } (D-40, D-44).
// The authentication guard runs before each route (D-135, D-137).
const apiRouter = Router({
  base: '/api',
  before: [authenticationGuard],
  catch: toProblem,
  // Router has no default 404. Without this function, the main router tries the web router.
  finally: [(response) => response ?? notFound()],
});
apiRoutes(apiRouter);

// The web router: each other path. Each error gets an error page. A ConsumerError gets a page of
// the same form with status 202 (D-40, D-44). A file in public/ comes before the Worker. Thus the
// web router gets only the paths that match no file (D-78).
// The authentication guard runs before each route (D-135, D-137).
const webRouter = Router({
  before: [authenticationGuard],
  catch: toErrorPage,
  // Router has no default 404. Without this function, the response gets status 500.
  finally: [(response, request) => response ?? notFoundPage(request)],
});
webRoutes(webRouter);

// The main router. It sends each request under /api to the API router, and each other request to
// the web router (D-40). The pattern /api/* also matches the path /api.
export const router = Router();
router.all('/api/*', apiRouter.fetch);
router.all('*', webRouter.fetch);
