# SafeCircle operations

GitHub main is the source branch. Run npm ci, npm run build and npm test with Node 24. Keep the Sites gateway in front of the worker. The gateway supplies authenticated user IDs. Never trust arbitrary identity headers on a self-hosted copy. Deploy the worker bundle and ordered D1 migrations together. No production database, tokens or signing keys belong in this repository.

## Timers

Circle requests process due events even without the separate clock. A standalone public POST /tick accepts no user payload and uses the server time only. It returns no records. A database lease allows one sweep every 45 seconds with a cursor over 25 circles at a time. A conflict leaves the next request to retry. Test a one-minute check-in with both pages closed. Confirm one overdue alert and one backup after a further minute without acknowledgement. Scheduling and delivery can be delayed as the number of circles increases.

The separate Cloudflare clock is configured for every minute. With an authorized Cloudflare Workers account run `npx wrangler deploy --config clock/wrangler.json` from the project root. Verify invocations in the provider dashboard. Alternatively use an existing reliable scheduler to POST to the site's /tick path each minute. No credentials or body are needed to invoke the bounded sweep. Keep the worker URL aligned with the production site. No scheduler is installed by publishing the Sites bundle.

## Notifications

Sites secret variables PUSH_PUBLIC and PUSH_SECRET hold the VAPID public and private P-256 material respectively. Existing subscriptions need re-enrollment on key rotation. On each device use Enable notifications. On iOS install to the home screen first. Permitted endpoints are limited to supported browser push services. Three subscriptions per user per circle are retained. Push carries a generic prompt. Disabling push removes that member's subscriptions in the selected circle. Opt out before leaving a shared device. Test browser delivery with controlled accounts. Provider acceptance is not delivery confirmation. Review failed dispatch counts in worker logs. This beta has no guaranteed queue for provider failures.

## Optional carrier backup

Disabled unless the operator supplies TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM and VERIFIED_CONTACTS as private runtime settings. The last variable is a JSON object mapping the verified recipient's site-specific member ID to a verified, consenting personal E.164 phone number. Never use emergency numbers. Validate ownership and consent outside the app, configure spend limits, and test with sandbox numbers. Select SMS or call under Safety controls on the approved recipient account. Another user designates that recipient as their backup. Only directed overdue backup events are eligible. Messages omit personal data. A 15-minute cooldown applies per member per circle. No real calls or texts occur in the test suite.

## Release gates

Test permission denial, revoked and expired pairings, low battery, locked phones, network loss, operator reliability, large-circle delays, disabled push and account switching. Require privacy and accessibility review before use with vulnerable participants. Use a managed release signing key and a monitored delivery queue before production.
