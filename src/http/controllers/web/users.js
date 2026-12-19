// The web controllers of the users (D-45, D-47). A web controller returns an HTML page. The tag
// html`...` escapes each value in the page (D-48, D-128).
import { query } from '@otar/zeg';
import { html, htmlPage } from '#/lib/html.js';
import GetUser from '#/queries/GetUser.js';

// Returns an HTML page with the email address of a user: GET /users/:ulid (D-45).
export async function getUserController(request) {
  const user = /** @type {{ ulid: string, email: string }} */ (
    await query(new GetUser({ userUlid: request.params.ulid }))
  );
  return htmlPage(
    'User',
    html`<h1>User</h1>
      <p>Email address: ${user.email}</p>`,
  );
}
