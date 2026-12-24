# SafeCircle delivery plan

The [requirements](REQUIREMENTS.md) describe the intended behavior. A feature is ready for safety use only after testing its failure modes on actual devices.

## Delivery and reliability

- Schedule deadlines independently of web visits. Keep timers durable and deduplicate backups.
- Enable opt-in Web Push and test with all family pages closed. Verify notification permission loss, expiry and device revocation.
- Add opt-in text and voice fallback to verified contacts, delivery receipts and spending limits. Never automatically dial emergency services.
- Support visible background GPS on Android with explicit permissions, battery controls and a stop action. Validate locked-screen behavior, offline retries and restart handling.

## Family controls and travel

- Support separate circles and expiring caregiver access. Isolate location recipients, storage, invitations and roles.
- Add end-to-end location protection with device authorization, recovery and key rotation. Review data retention.
- Support weekly rules, speed, direction, route deviation, inactivity, automatic arrival and explainable GPS uncertainty.
- Improve incident escalation, nearby responder suggestions, discreet activation, duress controls, accessibility and wearable support.

## Intelligence and release checks

- Test locally learned routines and anomalies, bilingual rules, summaries and multilingual assistance. Keep models out of emergency dispatch decisions.
- Exercise false alerts, stale signals and consent withdrawal in a controlled pilot. Measure missed alerts, delivery time, battery use and false positives. Complete privacy, accessibility and security reviews before any operational reliance.
