// A handler for an outside effect: it uses no aggregate (D-22, D-58). The kit has no email
// service. Thus the handler only writes a log line. The log line does not contain the email
// address, because the email address is personal data (D-28). If a project adds an email service,
// the handler must give idempotencyKey to the service. Then a second delivery of the same event
// does not send a second email.
export default class SendWelcomeEmailHandler {
  /** @param {import('./SendWelcomeEmail.js').default} message */
  handle({ userUlid, idempotencyKey }) {
    console.log({ message: 'welcome email', userUlid, idempotencyKey });
  }
}
