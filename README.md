# SafeCircle | CodeStorm web beta

Practice works without an account. Select Practice and simulate GPS uncertainty, an exit, a missed timer or caregiver alert. Open Respond, claim a task, and enter how safety was confirmed to close the incident. Reset practice to start again.

## Two-person trial

1. Both participants use separate ChatGPT accounts on the public site. Choose Start my circle. One creates a private circle and generates an invitation under Manage circle. The other uses the code under Have an invitation. Each code works once within 30 minutes. Use Manage circle to create, join or switch circles. Monitoring is scoped to the selected circle.
2. Keep both pages active. Check in, then try a one-minute Safety timer. Confirm it appears on the second device. Disconnect the first device after the server confirms the timer. The second should show a missed check-in after the deadline on its next sync.
3. Under Safe zones, tap Add zone and select the map. For GPS, use the privacy controls. Enable location on that device, choose a visibility mode and recipients, then save. Only test where safe. Zone events disclose crossings to all circle members. The map provider receives tile requests. Pausing clears live sharing but leaves timers running.
4. Use SOS only with everyone's prior agreement in a controlled test circle. It does not dispatch professional help. Do not submit genuine sensitive data for a hackathon test.

## Development

Node 24. Run npm ci, npm run build and npm test. For local practice run npx wrangler d1 execute DB --local --file drizzle/0000_circles.sql followed by the same command with drizzle/0001_schedule.sql and npm run dev. Hosted sign-in requires the Sites identity gateway. Never expose the local dev server or accept unverified identity headers on other hosting. The D1 adapter tests use in-memory SQLite and independent test identities. Browser UI tests use jsdom. The sample map is fictional. Sample avatars from i.pravatar.cc. Real map tiles © OpenStreetMap contributors.

## New pilot controls

- Open the profile → Safety controls. Choose an escalation contact, enable push on each device, or pair [SafeCircle Walk for Android](android/README.md). Test only with consenting participants. Large text, voice input, a bilingual guide and optional triple-tap SOS are available here. Android can mirror alerts to a paired watch through OS notification settings. There is no standalone watch app.
- Manage circle → Guest invite grants 1, 8, 24 or 168 hours. Guests can access circle history and participate in responses like ordinary members. Coordinates require separate explicit sharing. Remove access through Manage circle.
- Privacy → Safety controls → Register this browser on both devices. Compare displayed public keys directly. Select Journey or Emergency only, choose recipients and enable encryption. The browser seals precise coordinates separately for each approved key using TweetNaCl box. The server still sees times, memberships, activity, battery, mode, alert metadata and approximate locations. Map tiles can reveal the viewport to the map provider. This pilot trusts the delivered client. Key changes require reapproval. Browser storage loss means no key recovery. One registered browser per person per circle. Other signed-in devices cannot decrypt those points.
- Safe zones supports weekday/time windows in the device time zone. A crossing over two hours away from all of at least five previous same-direction samples is labelled unusual. This heuristic never suppresses an alert. Enable GPS first for optional timer checks. Select a zone as a destination and optionally a waypoint. The route is a straight-line corridor between the selected points. Automatic arrival ends a timer on two accurate inside readings. An inactivity notice needs successive readings. Route and inactivity checks stop on reload and do not replace manual confirmation.
- The default incident recap is deterministic. Optional AI recaps and time proposals require an already available browser LanguageModel. Proposals require review. Browser speech recognition may use the browser vendor's servers. The optional local duress code sends a visible SOS from Check in. It cannot hide an incident or guarantee discreet delivery.

## Operational limits

This is a demonstration and test build. The browser polls every six seconds when active. Timers are evaluated during circle requests and by the [clock endpoint](docs/OPERATIONS.md). Independent clock hosting requires separate activation. Push delivery depends on permission, device, network, provider and OS. An accepted event is not proof anyone received or acted on it. Provider credentials and verified numbers are required for optional SMS or voice backup. No automatic emergency dispatch.

Clear site data on shared devices. Coordinates, events, expired guest access and incidents are pruned on clock or circle requests. Storage expiry is not guaranteed during inactivity. Zone events can queue locally for up to an hour. Only the Android companion can attempt monitoring with a locked phone. Validate with physical devices, check privacy and complete safeguarding and accessibility reviews before any operational reliance.

[Live web beta](https://safecircle-codestorm-family.aiagentixz-7026.chatgpt.site) · [Requirements](docs/REQUIREMENTS.md) · [Roadmap](docs/ROADMAP.md) · [Operations](docs/OPERATIONS.md)
