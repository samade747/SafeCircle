# SafeCircle | CodeStorm web beta

Practice works without an account. Select Practice and simulate GPS uncertainty, an exit, a missed timer or caregiver alert. Open Respond, claim a task, and enter how safety was confirmed to close the incident. Reset practice to start again.

## Two-person trial

1. Both participants use separate ChatGPT accounts on the public site. Choose Start my circle. One creates a private circle and generates an invitation under Manage circle. The other uses the code under Have an invitation. Each code works once within 30 minutes. Each account can belong to one circle.
2. Keep both pages active. Check in, then try a one-minute Safety timer. Confirm it appears on the second device. Disconnect the first device after the server confirms the timer. The second should show a missed check-in after the deadline on its next sync.
3. Under Safe zones, tap Add zone and select the map. For GPS, use the privacy controls. Enable location on that device, choose a visibility mode and recipients, then save. Only test where safe. Zone events disclose crossings to all circle members. The map provider receives tile requests. Pausing clears live sharing but leaves timers running.
4. Use SOS only with everyone's prior agreement in a controlled test circle. It does not dispatch professional help. Do not submit genuine sensitive data for a hackathon test.

## Development

Node 24. Run npm ci, npm run build and npm test. For local practice run npx wrangler d1 execute DB --local --file drizzle/0000_circles.sql and npm run dev. Hosted sign-in requires the Sites identity gateway. Never expose the local dev server or accept unverified identity headers on other hosting. The D1 adapter tests use in-memory SQLite and independent test identities. Browser UI tests use jsdom. The sample map is fictional. Sample avatars from i.pravatar.cc. Real map tiles © OpenStreetMap contributors.

## Limits before operational use

This web beta polls every six seconds when active. Timers are evaluated on requests. No unattended scheduler, reliable background GPS, closed-app push, automatic SMS or emergency dispatch. Device permissions, network failures and browser suspension can interrupt monitoring. GPS measures the device only. No automatic detection of injury or danger. A call or SMS link requires a compatible device and user action. Zone events queue locally for up to an hour of retry eligibility. Timers and SOS require a server response. Last points, history and incident expiry are enforced on sync, with no guaranteed physical deletion during inactivity. Previously viewed locations cannot be recalled. Browser storage retains zones and local contacts. Clear site data on shared devices.

The bilingual time helper recognizes limited explicit patterns. Full AI interpretation, wearables, voice, duress PIN, automatic routing or deviation detection and professional response are outside this build. Validate on physical devices and obtain privacy, accessibility, security and safeguarding reviews before relying on this for vulnerable people.

[Live web beta](https://safecircle-codestorm-family.aiagentixz-7026.chatgpt.site) · [Requirements](docs/REQUIREMENTS.md) · [Roadmap](docs/ROADMAP.md)
