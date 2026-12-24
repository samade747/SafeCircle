import { buildPushPayload } from "@block65/webcrypto-web-push";
import { check } from "./engine.js";
export function subscription(s) {
  const u = new URL(s.endpoint);
  check(
    u.protocol === "https:" &&
      !u.port &&
      !u.username &&
      !u.password &&
      /^(fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com|(?:[a-z0-9-]+\.)*push\.apple\.com)$/.test(
        u.hostname,
      ) &&
      u.href.length < 900 &&
      /^[\w-]{87}$/.test(s.keys.p256dh) &&
      /^[\w-]{22}$/.test(s.keys.auth),
    "Unsupported push service",
  );
  return {
    endpoint: u.href,
    keys: { auth: s.keys.auth, p256dh: s.keys.p256dh },
  };
}
export async function sendPush(env, s) {
  const payload = await buildPushPayload(
    {
      data: "Open SafeCircle to review a circle alert.",
      options: { ttl: 300 },
    },
    subscription(s),
    {
      subject:
        "https://safecircle-codestorm-family.aiagentixz-7026.chatgpt.site",
      publicKey: env.PUSH_PUBLIC,
      privateKey: env.PUSH_SECRET,
    },
  );
  const r = await fetch(s.endpoint, {
    ...payload,
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw Error("Push refused " + r.status);
}
export async function fallback(env, id, kind) {
  const to = JSON.parse(env.VERIFIED_CONTACTS || "{}")[id];
  if (
    !to ||
    !/^\+[1-9]\d{6,14}$/.test(to) ||
    !env.TWILIO_SID ||
    !env.TWILIO_TOKEN ||
    !env.TWILIO_FROM
  )
    return;
  const words =
    "A SafeCircle alert is unanswered. Please open your family dashboard.";
  const call = kind === "call";
  let r = await fetch(
    "https://api.twilio.com/2010-04-01/Accounts/" +
      env.TWILIO_SID +
      "/" +
      (call ? "Calls" : "Messages") +
      ".json",
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
      headers: {
        Authorization: "Basic " + btoa(env.TWILIO_SID + ":" + env.TWILIO_TOKEN),
      },
      body: new URLSearchParams({
        To: to,
        From: env.TWILIO_FROM,
        ...(call
          ? { Twiml: "<Response><Say>" + words + "</Say></Response>" }
          : { Body: words }),
      }),
    },
  );
  if (!r.ok) throw Error("Carrier refused " + r.status);
}
export function notices(c, old, now) {
  const alerts = c.events.filter((e) => e.alert && !old.has(e.id));
  if (!alerts.length) return [];
  let recipients = [];
  for (let [id, m] of Object.entries(c.members)) {
    const relevant = alerts.filter((e) => !e.to || e.to === id);
    if (!relevant.length) continue;
    const carrier =
      m.channel &&
      relevant.some((e) => e.to === id) &&
      (!m.lastCall || now - m.lastCall > 900000);
    if (carrier) m.lastCall = now;
    recipients.push({
      id,
      pushes: m.pushes || [],
      carrier: carrier ? m.channel : null,
    });
  }
  return recipients;
}
export function deliver(env, ctx, recipients) {
  const jobs = [];
  for (let { id, pushes, carrier } of recipients) {
    if (env.PUSH_SECRET) for (let sub of pushes) jobs.push(sendPush(env, sub));
    if (carrier) jobs.push(fallback(env, id, carrier));
  }
  if (jobs.length)
    ctx.waitUntil(
      Promise.allSettled(jobs).then((results) => {
        let failed = results.filter((r) => r.status === "rejected").length;
        if (failed) console.warn("Unconfirmed alert deliveries", failed);
      }),
    );
}
