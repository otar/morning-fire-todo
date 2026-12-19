// Writes one log line for each dispatch (D-72). This function is a copy of logDispatch of the Zeg
// example Worker. The copy writes each log line as one JSON object, not as a text line (D-77). The
// router writes the errors (D-72). Thus this function writes only the class name and the code of an
// error.
export async function logDispatch(message, next, { kind, key }) {
  const start = Date.now();
  try {
    const result = await next();
    console.log({ message: 'dispatch', kind, key, ms: Date.now() - start, result: 'ok' });
    return result;
  } catch (error) {
    console.log({
      message: 'dispatch',
      kind,
      key,
      ms: Date.now() - start,
      result: 'error',
      error: { name: error?.name, code: error?.code },
    });
    throw error;
  }
}
