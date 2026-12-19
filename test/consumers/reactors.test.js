// A consumer never dispatches a background command (D-59). ESLint examines one file at a time.
// This test reads two folders. It compares the imports of each reactor with the class of each
// command. Of the consumers, only a reactor can import a command (D-129). Thus, of the consumer
// folders, the test reads only src/consumers/reactors/ (D-88).
import { describe, expect, it } from 'vitest';

// The glob patterns stay relative. They do not use the import aliases (D-123, D-127). Without
// reactors or without commands, a glob gives an empty object, and the test passes.
const reactorTexts = import.meta.glob('../../src/consumers/reactors/*.js', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const commands = /** @type {Record<string, { default?: { background?: boolean } }>} */ (
  import.meta.glob('../../src/commands/*.js', { eager: true })
);

describe('the reactors', () => {
  it('import no background command', () => {
    const problems = Object.entries(reactorTexts).flatMap(([path, text]) =>
      [...String(text).matchAll(/from '#\/commands\/(\w+)\.js'/g)]
        .map(([, name]) => name)
        .filter((name) => commands[`../../src/commands/${name}.js`]?.default?.background === true)
        .map(
          (name) =>
            `${path.slice('../../'.length)} imports the command ${name}, and ${name} has static background = true. A consumer never dispatches a background command (D-59, D-71).`,
        ),
    );
    expect(problems).toEqual([]);
  });
});
