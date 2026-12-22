// The authentication guard (D-114, D-135, T-02). It runs in the option before of the API router and
// of the web router. It refuses each request by default. The list of the public routes gives the
// routes that need no authentication. In the option before, request.params is empty. Thus the list
// uses the method and the path.
//
// - The guard first examines the header Origin. It refuses a request that can change data (each
//   method except GET and HEAD) if it comes from another origin. This includes the requests under
//   /api and the requests for the public routes. A browser sends this header with such a request
//   (D-136).
// - A request under /api needs an API token in the header Authorization: Bearer <token>. The API
//   does not read the session cookie.
// - Each other request needs the session cookie. The web routes do not read the header
//   Authorization.
//
// The guard puts the user ({ ulid, email }) and the hash of the token on the request. The controller
// puts the ULID of the user into the message (D-114).
import { env } from 'cloudflare:workers';
import { hashToken, sessionTokenFrom } from '#/lib/auth.js';
import { store } from '#/lib/durableObjects.js';
import { route } from '#/lib/routes.js';

const SAFE_METHODS = new Set(['GET', 'HEAD']);

export async function authenticationGuard(request) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (!SAFE_METHODS.has(request.method) && origin !== null && origin !== url.origin) {
    throw Object.assign(new Error('The request comes from another origin.'), {
      code: 'UNAUTHENTICATED',
    });
  }

  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    const token = /^Bearer +(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    const tokenHash = token === undefined ? null : await hashToken(token);
    const user = tokenHash === null ? null : await store(env.AUTH_STORE).getApiTokenUser(tokenHash);
    if (user === null) {
      throw Object.assign(new Error('The request has no valid API token.'), {
        code: 'UNAUTHENTICATED',
      });
    }
    request.user = user;
    request.tokenHash = tokenHash;
    return;
  }

  // A public route also reads the session. Then the layout of its page shows the correct links.
  const token = sessionTokenFrom(request.headers.get('cookie'));
  const tokenHash = token === null ? null : await hashToken(token);
  const user = tokenHash === null ? null : await store(env.AUTH_STORE).getSessionUser(tokenHash);
  if (user === null) {
    // The routes get their names after this module starts. Thus the guard makes the list here
    // (D-141).
    const publicRoutes = [
      `GET ${route('signup.show')}`,
      `POST ${route('signup.store')}`,
      `GET ${route('login.show')}`,
      `POST ${route('login.store')}`,
    ];
    if (publicRoutes.includes(`${request.method} ${url.pathname}`)) {
      return;
    }
    throw Object.assign(new Error('Log in first.'), { code: 'UNAUTHENTICATED' });
  }
  request.user = user;
  request.tokenHash = tokenHash;
}
