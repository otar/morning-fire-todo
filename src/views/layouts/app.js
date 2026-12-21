// The layout of each page and of each error page (D-139, D-144). It makes the full HTML document:
// the style sheet and the icon of public/, a header with the name of the app and the links, and the
// content in the element main. `user` is the user that the authentication guard put on the
// request, or null (D-137). A user gets the links of the app and a form to log out. Without a user,
// the header has the links to log in and to sign up. The form needs no script (D-136).
import { html } from '#/lib/html.js';

/** @typedef {{ email: string } | null | undefined} LayoutUser */

/**
 * @param {{ title: string, user: LayoutUser }} options
 * @param {unknown} content
 */
export function appLayout({ title, user }, content) {
  const links = user
    ? html`<a href="/todos">Todos</a>
        <a href="/account">${user.email}</a>
        <form method="post" action="/logout">
          <button type="submit" class="link">Log out</button>
        </form>`
    : html`<a href="/login">Log in</a> <a href="/signup">Sign up</a>`;
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <link rel="stylesheet" href="/styles.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <header class="site-header">
          <a class="brand" href="/todos">Todos</a>
          <nav>${links}</nav>
        </header>
        <main>${content}</main>
      </body>
    </html> `;
}
