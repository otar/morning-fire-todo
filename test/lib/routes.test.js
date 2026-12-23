import { ulid } from 'durable-events';
import { describe, expect, it } from 'vitest';
import { named, redirect, route } from '#/lib/routes.js';

// The test gives names to its own paths. Thus it does not use a route of the project (D-141).
named('test.show', '/tests/:ulid');
named('api.test.show', '/tests/:ulid');
named('api.test.index', '/tests');

describe('the URL helpers', () => {
  it('returns the path of a named route for the router', () => {
    expect(named('test.email', '/tests/:ulid/email')).toBe('/tests/:ulid/email');
  });

  it('throws an error if two routes get the same name', () => {
    expect(() => named('test.show', '/tests/:ulid')).toThrow('Two routes have the name test.show.');
  });

  it('gives the URL of a route', () => {
    const testUlid = ulid();

    expect(route('test.show', { ulid: testUlid })).toBe(`/tests/${testUlid}`);
  });

  it('adds /api to the URL of an API route', () => {
    const testUlid = ulid();

    expect(route('api.test.show', { ulid: testUlid })).toBe(`/api/tests/${testUlid}`);
    expect(route('api.test.index')).toBe('/api/tests');
  });

  it('puts the third argument into the query string', () => {
    const testUlid = ulid();

    expect(route('test.show', { ulid: testUlid }, { tab: 'email', page: 2, all: false })).toBe(
      `/tests/${testUlid}?tab=email&page=2&all=false`,
    );
  });

  it('encodes each value of the path and of the query string', () => {
    expect(route('test.show', { ulid: 'a/b?c' }, { tab: 'x&y=z' })).toBe(
      '/tests/a%2Fb%3Fc?tab=x%26y%3Dz',
    );
  });

  it('throws an error for a name that no route has', () => {
    expect(() => route('test.shwo')).toThrow('No route has the name test.shwo.');
    expect(() => redirect('/tests')).toThrow('No route has the name /tests.');
  });

  it('throws an error for a missing or empty parameter of the path', () => {
    const message = 'The route test.show needs the parameter ulid.';

    expect(() => route('test.show')).toThrow(message);
    expect(() => route('test.show', { ulid: undefined })).toThrow(message);
    expect(() => route('test.show', { ulid: '' })).toThrow(message);
  });

  it('throws an error for a field that is not in the path', () => {
    expect(() => route('test.show', { ulid: ulid(), tab: 'email' })).toThrow(
      'The path of the route test.show has no parameter tab.',
    );
  });

  // The type check refuses the array and the object. Thus the test casts each value (D-80).
  it('throws an error for a query value that is not a string, a number, or a boolean', () => {
    for (const value of [null, undefined, ['a', 'b'], {}]) {
      const tab = /** @type {any} */ (value);

      expect(() => route('test.show', { ulid: ulid() }, { tab })).toThrow(
        'The query field tab of the route test.show needs a string, a number, or a boolean.',
      );
    }
  });

  it('returns a redirect to a route with status 303 and more headers', () => {
    const testUlid = ulid();

    const response = redirect(
      'test.show',
      { ulid: testUlid },
      { tab: 'email' },
      { 'set-cookie': 'session=x' },
    );

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(`/tests/${testUlid}?tab=email`);
    expect(response.headers.get('set-cookie')).toBe('session=x');
  });
});
