# External integration setup checklist

The project deliberately does not fake external integrations. Keep API keys on the server, never in browser JavaScript or committed source files.

## AI assistant (Gemini or OpenAI)

- Create a provider account and API key.
- Add the key to the server environment (`GEMINI_API_KEY` or `OPENAI_API_KEY`).
- Implement a server-side adapter with request timeouts, input/output limits, safe error handling and token/cost limits.
- Do not send personal passenger details, phone numbers, payment information or other private data to an AI provider.
- Keep dispatch recommendations as suggestions requiring authorized human approval.
- Until that adapter is implemented, `/api/assistant` uses a local rule-based demo only.

## Real GPS and map routing

- Choose a supported GPS/telematics device or provider and obtain permission to access each vehicle feed.
- Define a normalized location schema: vehicle ID, latitude, longitude, timestamp, accuracy and device status.
- Reject stale or inaccurate locations; show last-update time to users.
- Choose a road-routing provider for actual road geometry and ETA. OpenStreetMap tile display alone is not a routing/GPS feed.
- Replace demo interpolated coordinates only after validating the incoming feed.

## Notifications

- Choose and configure an SMS provider, email SMTP/provider and/or Firebase Cloud Messaging.
- Store provider credentials as server-side environment variables.
- Add consent, opt-out, retry, delivery status and audit records.
- Current activity notifications are stored in SQLite; there is no real SMS/email/push delivery.

## Payments and ticketing

- Complete provider merchant onboarding and use the provider's hosted/official payment flow.
- Verify payment status server-side with signed webhooks.
- Add booking expiry, seat locking, idempotency, receipts, refunds and reconciliation before accepting money.
- Never store raw card numbers, CVVs, UPI PINs or passwords.

## Production deployment

- Set a stable random `SAATHI_SECRET_KEY`, secure cookie mode and strong unique account credentials.
- Use HTTPS, a production WSGI server, managed database backups, monitoring, rate limits and security tests.
- Review privacy, retention and accessibility requirements before enabling public passenger accounts.
