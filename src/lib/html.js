// The HTML helpers of the views, of the web controllers, and of the error pages (D-121, D-128). The
// views in src/views/ make the HTML of the pages. The layout is in src/views/layouts/ (D-139,
// D-144).

const ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

// HTML that is safe to put into a page. Only html`...` and raw() make an instance.
class SafeHtml {
  #text;

  constructor(text) {
    this.#text = text;
  }

  toString() {
    return this.#text;
  }
}

// Changes one value of html`...` into HTML text. The function changes the characters & < > " and '
// of a value into HTML entities. Then a value cannot add HTML to the page (D-128).
function toHtml(value) {
  if (value instanceof SafeHtml) {
    return value.toString();
  }
  if (Array.isArray(value)) {
    return value.map(toHtml).join('');
  }
  if (value === null || value === undefined || value === false) {
    return '';
  }
  return String(value).replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

// The tag of a template literal that contains HTML. The tag escapes each value in the literal. It
// does not escape the result of a second html`...` or of raw(). An array gives its items, one after
// the other. The values null, undefined, and false give no text (D-128).
/**
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {SafeHtml}
 */
export function html(strings, ...values) {
  return new SafeHtml(
    strings.reduce((text, string, index) => text + toHtml(values[index - 1]) + string),
  );
}

// Marks a string as HTML. html`...` does not escape it. Use this function only for HTML of your own
// code. Never give it a value of an end user (D-128).
/**
 * @param {string} text
 * @returns {SafeHtml}
 */
export function raw(text) {
  return new SafeHtml(String(text));
}

// The headers of each HTML page and of each error page (D-128). The Content-Security-Policy permits
// only the files of the same origin. It does not permit inline scripts, inline styles, inline event
// handlers, and javascript: URLs. Thus HTML that a value adds to a page cannot run a script. To
// permit more sources, change this constant.
const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'content-security-policy':
    "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
};

// Returns an HTML response with the page, the status, and the headers of each HTML page (D-128).
// Make `page` with a page view of src/views/pages/ (D-144). If `page` is a string, this function
// escapes it. Thus a string cannot add HTML to the response.
/**
 * @param {unknown} page
 * @param {number} [status]
 * @returns {Response}
 */
export function htmlPage(page, status = 200) {
  return new Response(String(html`${page}`), { status, headers: HEADERS });
}

// Returns a response with status 303 See Other. The browser then gets the page at `location` with
// the method GET (D-136). `headers` contains more headers, for example Set-Cookie.
/**
 * @param {string} location
 * @param {Record<string, string>} [headers]
 * @returns {Response}
 */
export function redirect(location, headers = {}) {
  return new Response(null, { status: 303, headers: { location, ...headers } });
}
