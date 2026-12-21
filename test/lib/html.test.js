import { describe, expect, it } from 'vitest';
import { html, htmlPage, raw, redirect } from '#/lib/html.js';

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

  it('returns an HTML response with the page and the status', async () => {
    const response = htmlPage(html`<p>Body</p>`, 404);

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(await response.text()).toBe('<p>Body</p>');
  });

  it('gives each page the Content-Security-Policy header and the nosniff header', () => {
    const response = htmlPage(html`<p>Body</p>`);

    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    );
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  // A controller that gives a string, not a page view, cannot add HTML to the page (D-144).
  it('escapes a page that is a string', async () => {
    const page = await htmlPage('<script>alert(1)</script>').text();

    expect(page).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(page).not.toContain('<script>');
  });

  it('returns a redirect with status 303 and more headers', () => {
    const response = redirect('/todos', { 'set-cookie': 'session=x' });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/todos');
    expect(response.headers.get('set-cookie')).toBe('session=x');
  });
});
