// The import of 'cloudflare:test' runs src/index.js before the tests of each file. Thus Zeg() and
// setupDurableEvents() run before each test file.
import 'cloudflare:test';
