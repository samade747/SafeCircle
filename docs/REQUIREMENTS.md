# SafeCircle | Family safety requirements

CodeStorm • Product plan v1 • Proposed features and acceptance tests

**Goal** — Give families a way to notice an unexpected departure, check on someone even inside a familiar place, and see who is helping. Each member controls what they share.

## Core family alert

Members join a private circle by invitation. A member approves a zone, its schedule, and what the circle can see. For an enabled family-wide rule, a confirmed exit sends one alert to every authorized member of the circle. Entry notifications are optional. A check-in can follow the alert without delaying it.

Evaluate crossings on the device. Use the age and reported accuracy of each reading, distance from the boundary and recent movement. Request another reading when the first is ambiguous. Show uncertainty if it persists. Group repeated readings from one crossing into one event. Explain what triggered the alert within the member's sharing permissions.

**Acceptance test** — Simulate one imprecise reading just outside school, then a return inside. No confirmed departure should appear. Simulate a sustained, accurate exit. Every authorized member receives one event. A removed member receives none.

## 1. Privacy and independence

Let the member preview the exact message and map visibility for each audience before enabling a rule.

| Mode | What recipients can see |
|---|---|
| Status only | Check-in time, assistance request or missed check-in. No coordinates, place names or route. |
| Approximate | A broad area selected by the member. The device sends only coarse location. |
| Journey | Live location for selected contacts until the agreed end time, completion or revocation. |
| Emergency | Precise location only for approved triggers and recipients, with an expiry. |
| Paused | Sharing paused. No new automatic location updates or zone events. Manual SOS remains available. |

Treat named zone alerts as location disclosures requiring separate consent. Allow members to revoke access and leave a circle. Enforce permissions on the server, including history, exports and notification content. Explain active timers before pausing and offer separate cancellation. Minimize stored data and expire temporary access automatically.

**Acceptance test** — In status-only mode, check the outbound requests, family dashboard and notifications for coordinates and place names. Start a temporary journey, revoke access and verify that the previous viewer can no longer retrieve the location.

## 2. When a phone goes offline

- Show the last successful update, its age, last reported battery and next check-in deadline. Show a last known point and movement only when permitted. Label old information clearly. Never infer the cause of a disconnect.
- Require server confirmation before showing a timer as armed. If the deadline passes without confirmation, the server alerts designated contacts even if the phone is off. Describe the event as a missed check-in.
- Queue permitted updates locally. On reconnect, verify consent, preserve observation times, discard expired data and avoid duplicate incidents. An old reading cannot replace a newer one.
- Distinguish an unsent SOS from a server-accepted alert and a human acknowledgement. Offer a direct call or SMS option when available. No channel can guarantee delivery without connectivity.

**Acceptance test** — Arm a timer, disconnect the phone and advance past the deadline. A connected contact sees one missed check-in with the last update time. Reconnect and replay queued events. The alert stays unique and the family sees the actual confirmation time.

## 3. Who is helping?

Create one shared incident with a timeline. Display who has acknowledged, who is calling, who is going to the location and who is contacting local assistance. Let each person claim or hand off a task. Show unclaimed tasks. If no one accepts within the configured interval or a responder withdraws, notify approved backup contacts. Acknowledging an alert leaves the incident open. Record who confirmed safety, when and how before closing it.

**Acceptance test** — Two relatives claim the same task at once. One becomes the owner, and the other sees the available tasks. Have the owner withdraw. Verify backup notification and handoff. Confirm that viewing a notification never marks the person safe.

## 4. Help inside a safe zone

Keep manual SOS available in every zone. Send it immediately without GPS verification or a check-in countdown. Allow timed sessions for a walk, taxi ride, meeting, exercise or time alone at home. Choose contacts, a deadline, an optional destination and optional route or inactivity checks. Offer “I'm OK”, “Add time” and “I need help”. Confirm deadline changes with the server. Escalate missed check-ins even if the phone stays inside the zone.

**Acceptance test** — Stay inside the campus boundary for an entire session. Let the check-in expire and verify the family alert. In a second session, press SOS before expiry. Verify immediate dispatch and that remaining inside the zone never closes the incident.

## 5. Dementia-related wandering and caregiver support

The [Alzheimer’s Association](https://www.alz.org/help-support/caregiving/safety/wandering) reports that six in ten people living with dementia will wander at least once. SafeCircle should support a caregiver-led response while respecting the person's autonomy.

- Agree on a walking area, usual return time and authorized caregivers with the person or an appropriate authorized representative. Make monitoring visible. Provide large, clearly labelled controls to call a caregiver.
- Notify caregivers immediately on a detected high-risk departure, missed return or reported disappearance. Flag uncertain readings as uncertain. Skip routine check-in delays and allow a caregiver to report someone missing at any time.
- Show the last reliable observation, its time, accuracy and direction of movement when available and permitted. Let caregivers divide search tasks and record when someone confirms the person has been located.
- If someone is missing, prompt caregivers to begin searching immediately and contact local emergency services as appropriate. A phone left at home cannot establish the person's whereabouts. Never close a search solely because a device appears at home.

**Acceptance test** — Simulate a morning walk with an 8 AM return. A high-risk departure at 7:20 AM alerts caregivers immediately. In a separate run, leave the phone at home and report the person missing. The incident must remain open until someone confirms the outcome.

## CodeStorm demo

Use two family views and a simulated clock. Start a status-only campus session, disconnect the participant's phone, and show the missed check-in on the family view. Have one relative claim a call and another take a backup task. End with the morning walk scenario to show why caregiver alerts bypass the ordinary countdown. Label simulated events and use test contacts only.

Before real-world use, test background location and notifications on physical devices, validate access controls and review escalation timing with families and caregivers. SafeCircle cannot guarantee detection, delivery or emergency assistance.
