// The HTML helpers of the web controllers and of the error pages (D-121, D-128).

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

// Returns an HTML response with a small page. Make `body` with html`...`. If `body` is a string,
// this function escapes it.
/**
 * @param {string} title
 * @param {unknown} body
 * @param {number} [status]
 * @returns {Response}
 */
export function htmlPage(title, body, status = 200) {
  const page = html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
      </head>
      <body>
        ${body}
      </body>
    </html> `;
  return new Response(String(page), { status, headers: HEADERS });
}
