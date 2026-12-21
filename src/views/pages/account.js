// The account page: GET /account (D-137, D-144). It has the forms for the API token. `account` is
// the result of the query GetUser.
import { html } from '#/lib/html.js';
import { appLayout } from '#/views/layouts/app.js';

/**
 * @param {{
 *   user: import('#/views/layouts/app.js').LayoutUser,
 *   account: { ulid: string, email: string },
 * }} data
 */
export function accountPage({ user, account }) {
  return appLayout(
    { title: 'Account', user },
    html`<h1>Account</h1>
      <p>Email address: ${account.email}</p>
      <h2>API token</h2>
      <p>
        Each request to the API under <code>/api</code> needs an API token in the header
        <code>Authorization: Bearer &lt;token&gt;</code>. You can have one API token. A new API
        token replaces the old API token.
      </p>
      <div class="inline">
        <form method="post" action="/account/api-token">
          <button type="submit" class="primary">Create API token</button>
        </form>
        <form method="post" action="/account/api-token/revoke">
          <button type="submit" class="danger">Revoke API token</button>
        </form>
      </div>`,
  );
}
