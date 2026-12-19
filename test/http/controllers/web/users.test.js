import { env, exports } from 'cloudflare:workers';
import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';

// Sends a request to the Worker, as a browser does (D-86).
function web(path) {
  return exports.default.fetch(`https://example.com${path}`);
}

// The Content-Security-Policy header of each page and of each error page.
const policy = "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

describe('the user web routes', () => {
  it('returns an HTML page with the email address of a user', async () => {
    const created = await exports.default.fetch('https://example.com/api/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'a@example.com' }),
    });
    const { ulid: userUlid } = await created.json();

    const response = await web(`/users/${userUlid}`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('content-security-policy')).toBe(policy);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    // Without the tag html, the page shows its markup as text (D-128).
    const page = await response.text();
    expect(page).toContain('<h1>User</h1>');
    expect(page).toContain('Email address: a@example.com');
  });

  // The API refuses this email address. Thus the test writes the row directly to the read model.
  // All tests of this file use the instance 'global'. Thus the test uses a new ULID as the key
  // (D-89).
  it('escapes an email address that contains HTML', async () => {
    const userUlid = ulid();
    const email = `"><img src=x onerror=alert(1)>&'`;
    await env.USERS_READ_MODEL.getByName('global').addUser({ ulid: userUlid, email, version: 1 });

    const response = await web(`/users/${userUlid}`);

    expect(response.status).toBe(200);
    const page = await response.text();
    expect(page).not.toContain('<img src=x');
    expect(page).toContain('Email address: &quot;&gt;&lt;img src=x onerror=alert(1)&gt;&amp;&#39;');
  });

  // An error of a web route gets an error page, not a problem response (D-42).
  it('returns a 404 error page for an unknown user, and for a path ULID that is not valid', async () => {
    for (const path of [`/users/${ulid()}`, '/users/not-a-ulid']) {
      const response = await web(path);
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
      expect(response.headers.get('content-security-policy')).toBe(policy);
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await response.text()).toContain('<h1>404 Not Found</h1>');
    }
  });
});
