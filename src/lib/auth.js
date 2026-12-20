// The helpers of the authentication (D-137): the password hashes, the random tokens, and the
// session cookie. A controller makes a token. A command handler hashes and verifies a password. The
// authentication guard hashes a token and reads the session cookie. The store keeps only hashes.

// The number of PBKDF2 iterations. workerd refuses a number that is more than 100000.
const PASSWORD_ITERATIONS = 100000;

// The name of the session cookie, and its time in seconds: 30 days (D-137).
const SESSION_COOKIE = 'session';
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

/** @param {Uint8Array} bytes */
function toBase64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}

/** @param {string} text */
function fromBase64(text) {
  return Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
}

/**
 * @param {string} password
 * @param {Uint8Array} salt
 * @param {number} iterations
 */
async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256),
  );
}

// Returns the hash of a password, with its parameters and a random salt. The form is
// pbkdf2-sha256$<iterations>$<salt>$<hash>.
/**
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, PASSWORD_ITERATIONS);
  return `pbkdf2-sha256$${PASSWORD_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

// Returns true if the password agrees with the stored hash. For an unknown email address, `stored`
// is null. Then the function also derives a hash, and returns false. Thus the time of the response
// does not show if an account has the email address.
/**
 * @param {string} password
 * @param {string | null} stored
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, stored) {
  const [scheme, iterations, salt, hash] = (stored ?? '').split('$');
  const count = Number(iterations);
  if (scheme !== 'pbkdf2-sha256' || !(count > 0 && count <= PASSWORD_ITERATIONS)) {
    await derive(password, new Uint8Array(16), PASSWORD_ITERATIONS);
    return false;
  }
  const expected = fromBase64(hash);
  const actual = await derive(password, fromBase64(salt), count);
  return actual.length === expected.length && crypto.subtle.timingSafeEqual(actual, expected);
}

// Returns a new random token: 32 bytes in base64url. A token is a session token or an API token.
/** @returns {string} */
export function newToken() {
  return toBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

// Returns the SHA-256 hash of a token, in hexadecimal. The store keeps only this hash (D-137).
/**
 * @param {string} token
 * @returns {Promise<string>}
 */
export async function hashToken(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Returns the value of the header Set-Cookie for a new session (D-137). The browser does not give
// the cookie to a script (HttpOnly), sends it only over HTTPS (Secure), and does not send it with a
// POST request from another site (SameSite=Lax).
/**
 * @param {string} token
 * @returns {string}
 */
export function sessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`;
}

// Returns the value of the header Set-Cookie that deletes the session cookie.
/** @returns {string} */
export function expiredSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

// Returns the session token in the value of a Cookie header, or null.
/**
 * @param {string | null} header
 * @returns {string | null}
 */
export function sessionTokenFrom(header) {
  for (const part of (header ?? '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === SESSION_COOKIE && value.length > 0 && value.join('=') !== '') {
      return value.join('=');
    }
  }
  return null;
}
