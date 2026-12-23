// The page that shows a new API token one time: POST /account/api-token (T-02, D-140). The store
// keeps only the hash of the token.
import { html } from '#/lib/html.js';
import { route } from '#/lib/routes.js';
import { appLayout } from '#/views/layouts/app.js';

/** @param {{ user: import('#/views/layouts/app.js').LayoutUser, token: string }} data */
export function apiTokenPage({ user, token }) {
  return appLayout(
    { title: 'API token', user },
    html`<h1>API token</h1>
      <p>Copy this API token now. The app keeps only a hash of it. Thus it cannot show it again.</p>
      <code class="token">${token}</code>
      <p><a href="${route('account.show')}">Back to the account</a></p>`,
  );
}
