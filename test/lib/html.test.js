import { describe, expect, it } from 'vitest';
import { html, htmlPage, layout, raw, redirect } from '#/lib/html.js';

describe('the HTML helpers', () => {
  it('escapes each value of html`...`, in text and in an attribute', () => {
    const value = `<a href="x">Tom & Ann's</a>`;

    expect(String(html`<p title="${value}">${value}</p>`)).toBe(
      '<p title="&lt;a href=&quot;x&quot;&gt;Tom &amp; Ann&#39;s&lt;/a&gt;">' +
        '&lt;a href=&quot;x&quot;&gt;Tom &amp; Ann&#39;s&lt;/a&gt;</p>',
    );
  });

  it('does not escape the result of a second html`...` or of raw()', () => {
    const item = html`<i>${'<b>'}</i>`;

    expect(String(html`<p>${item}${raw('<b>raw</b>')}</p>`)).toBe(
      '<p><i>&lt;b&gt;</i><b>raw</b></p>',
    );
  });

  it('gives each item of an array, and no text for null, undefined, and false', () => {
    const items = ['<a>', 'b'].map((item) => html`<i>${item}</i>`);

    expect(String(html`<p>${items}${null}${undefined}${false}${0}</p>`)).toBe(
      '<p><i>&lt;a&gt;</i><i>b</i>0</p>',
    );
  });

  it('escapes an item of an array that is a string', () => {
    expect(String(html`<p>${['<a>', html`<b>x</b>`]}</p>`)).toBe('<p>&lt;a&gt;<b>x</b></p>');
  });

  it('returns an HTML response with the status and an escaped title', async () => {
    const response = htmlPage('A <title>', html`<p>Body</p>`, 404);

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    const page = await response.text();
    expect(page).toContain('<title>A &lt;title&gt;</title>');
    expect(page).toContain('<p>Body</p>');
  });

  it('gives each page the Content-Security-Policy header and the nosniff header', () => {
    const response = htmlPage('Title', html`<p>Body</p>`);

    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    );
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  // A controller that gives a string, not html`...`, cannot add HTML to the page.
  it('escapes a body that is a string', async () => {
    const page = await htmlPage('Title', '<script>alert(1)</script>').text();

    expect(page).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(page).not.toContain('<script>');
  });

  // The layout of a user has the links of the app and the form to log out (D-139).
  it('gives the links of the app, the escaped email address, and the form to log out', () => {
    const page = String(layout({ email: '<a>@example.com' }, html`<p>Content</p>`));

    expect(page).toContain('<a href="/todos">Todos</a>');
    expect(page).toContain('<a href="/account">&lt;a&gt;@example.com</a>');
    expect(page).toContain('<form method="post" action="/logout">');
    expect(page).toContain('<main><p>Content</p></main>');
    expect(page).not.toContain('href="/login"');
  });

  it('gives the links to log in and to sign up without a user', () => {
    const page = String(layout(null, html`<p>Content</p>`));

    expect(page).toContain('<a href="/login">Log in</a>');
    expect(page).toContain('<a href="/signup">Sign up</a>');
    expect(page).not.toContain('action="/logout"');
  });

  it('returns a redirect with status 303 and more headers', () => {
    const response = redirect('/todos', { 'set-cookie': 'session=x' });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/todos');
    expect(response.headers.get('set-cookie')).toBe('session=x');
  });
});
