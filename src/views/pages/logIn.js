// The page with the form to log in: GET /login (T-02, D-140). After a sign-up, `registered` is
// true, and the page shows a notice.
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';
import { appLayout } from '#/views/layouts/app.js';

/** @param {{ user: import('#/views/layouts/app.js').LayoutUser, registered: boolean }} data */
export function logInPage({ user, registered }) {
  return appLayout(
    { title: 'Log in', user },
    html`<h1>Log in</h1>
      ${registered && html`<p class="notice">Your account is ready. Log in.</p>`}
      <form class="stack" method="post" action="${route('login.store')}">
        <div>
          <label for="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            maxlength="254"
            autocomplete="email"
            required
          />
        </div>
        <div>
          <label for="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            maxlength="200"
            autocomplete="current-password"
            required
          />
        </div>
        <div>
          <button type="submit" class="primary">Log in</button>
        </div>
      </form>
      <p class="muted">Do you have no account? <a href="${route('signup.show')}">Sign up</a>.</p>`,
  );
}
