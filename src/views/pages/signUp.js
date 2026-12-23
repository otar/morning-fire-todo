// The page with the form to sign up: GET /signup (D-136, D-140). The attributes of the inputs let
// the browser examine the values before it sends the form. The controller of POST /signup examines
// them again (D-30).
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';
import { appLayout } from '#/views/layouts/app.js';

/** @param {{ user: import('#/views/layouts/app.js').LayoutUser }} data */
export function signUpPage({ user }) {
  return appLayout(
    { title: 'Sign up', user },
    html`<h1>Sign up</h1>
      <form class="stack" method="post" action="${route('signup.store')}">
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
          <label for="password">Password (8 characters or more)</label>
          <input
            id="password"
            name="password"
            type="password"
            minlength="8"
            maxlength="200"
            autocomplete="new-password"
            required
          />
        </div>
        <div>
          <button type="submit" class="primary">Sign up</button>
        </div>
      </form>
      <p class="muted">Do you have an account? <a href="${route('login.show')}">Log in</a>.</p>`,
  );
}
