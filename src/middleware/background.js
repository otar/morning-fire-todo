// This function is a copy of background of the Zeg example Worker. The copy writes each log line as
// one JSON object, not as a text line (D-77).
import { waitUntil } from 'cloudflare:workers';

// Runs a command in the background if its class has `static background = true` (D-71). The
// handler starts at once, but command() does not wait for it. waitUntil() keeps the Worker alive
// until the handler completes. The caller does not get an error of the handler. Thus this function
// writes the error to the log. This log write is an exception to the rule of D-72 that only the
// router writes an error to the log.
export function background(message, next, { kind, key }) {
  if (kind !== 'command' || message.constructor.background !== true) {
    return next();
  }
  const work = next().catch((error) => {
    // JSON.stringify() of an Error gives "{}". With the list of the fields, the log line contains
    // these fields of the error and of each cause (D-72).
    console.error({
      message: 'background command failed',
      kind,
      key,
      error: JSON.parse(
        JSON.stringify(error ?? null, ['name', 'message', 'code', 'stack', 'cause']),
      ),
    });
  });
  waitUntil(work);
  return undefined;
}
