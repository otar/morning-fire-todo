// This function is a copy of traceDispatch of the Zeg example Worker (D-70).
import { tracing } from 'cloudflare:workers';

// Runs each dispatch in a span, for example "command ./commands/RegisterUser". If traces are
// off, the span contains no data (D-77).
export function traceDispatch(message, next, { kind, key }) {
  return tracing.enterSpan(`${kind} ${key}`, () => next());
}
