import { describe, expect, it } from 'vitest';
import { html } from '#/lib/html.js';
import { appLayout } from '#/views/layouts/app.js';

// The layout of each page and of each error page (D-140, T-04). The route tests and the tests of
// toErrorPage() examine the pages and the partials.
describe('the layout of the app', () => {
  it('makes the full document with the escaped title, the style sheet, and the content', () => {
    const page = String(appLayout({ title: 'A <title>', user: null }, html`<p>Content</p>`));

    expect(page).toMatch(/^<!doctype html>/);
    expect(page).toContain('<title>A &lt;title&gt;</title>');
    expect(page).toContain('<link rel="stylesheet" href="/styles.css" />');
    expect(page).toContain('<main><p>Content</p></main>');
  });

  // The layout of a user has the links of the app and the form to log out (T-04).
  it('gives the links of the app, the escaped email address, and the form to log out', () => {
    const user = { email: '<a>@example.com' };
    const page = String(appLayout({ title: 'Todos', user }, html`<p>Content</p>`));

    expect(page).toContain('<a href="/todos">Todos</a>');
    expect(page).toContain('<a href="/account">&lt;a&gt;@example.com</a>');
    expect(page).toContain('<form method="post" action="/logout">');
    expect(page).not.toContain('href="/login"');
  });

  it('gives the links to log in and to sign up without a user', () => {
    const page = String(appLayout({ title: 'Log in', user: null }, html`<p>Content</p>`));

    expect(page).toContain('<a href="/login">Log in</a>');
    expect(page).toContain('<a href="/signup">Sign up</a>');
    expect(page).not.toContain('action="/logout"');
  });
});
