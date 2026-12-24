export const modes = [
  "Status only",
  "Approximate",
  "Journey",
  "Emergency only",
  "Paused",
];
export function distance(a, b) {
  let rad = Math.PI / 180;
  return (
    12742000 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
            Math.cos(a.lat * rad) *
              Math.cos(b.lat * rad) *
              Math.sin(((b.lng - a.lng) * rad) / 2) ** 2,
        ),
      ),
    )
  );
}
export function assess(z, p, now) {
  if (!p || now - p.at > 60000 || p.at <= z.last || p.accuracy > z.r) {
    z.count = 0;
    return "uncertain";
  }
  z.last = p.at;
  let d = distance(z, p) - z.r;
  if (Math.abs(d) <= p.accuracy) {
    z.count = 0;
    return "uncertain";
  }
  let next = d > 0 ? "outside" : "inside";
  if (next === z.state) {
    z.count = 0;
    return;
  }
  if (!z.state) {
    z.state = next;
    return;
  }
  z.count = (z.count || 0) + 1;
  if (z.count < (z.care && next === "outside" ? 1 : 2)) return "checking";
  z.count = 0;
  z.state = next;
  return next;
}
export function check(ok, msg = "Invalid request") {
  if (!ok) throw Error(msg);
}
export function clean(v) {
  check(
    typeof v === "string" && v.trim() && v.length <= 48,
    "Enter 1–48 characters",
  );
  return v.trim();
}
export const member = (name) => ({
  name: clean(name),
  mode: modes[0],
  until: 0,
});
export const make = (id, name, title) => ({
  title: clean(title),
  owner: id,
  members: { [id]: member(name) },
  events: [],
  cases: [],
});
export function log(c, msg, now, alert = false, to = null) {
  c.events.unshift({ msg, alert, to, at: now, id: crypto.randomUUID() });
  c.events = c.events.slice(0, 80);
}
export function openCase(c, id, reason, now) {
  let m = c.members[id],
    incident = c.cases.find((x) => !x.end && x.person === id);
  if (!incident) {
    incident = {
      id: crypto.randomUUID(),
      person: id,
      name: m.name,
      at: now,
      tasks: {},
      notes: [],
    };
    c.cases.unshift(incident);
  }
  incident.reason = reason;
  incident.backup = now + 60000;
  incident.ack = null;
  log(c, m.name + " · " + reason, now, true);
  incident.notes.unshift(c.events[0]);
}
export function tick(c, now) {
  for (let [id, m] of Object.entries(c.members)) {
    if (m.expires && m.expires <= now) {
      delete c.members[id];
      for (const u of Object.values(c.members)) {
        if (u.audience) u.audience = u.audience.filter((k) => k !== id);
        if (u.backupTo === id) delete u.backupTo;
        if (u.boxes) delete u.boxes[id];
      }
      for (let incident of c.cases) {
        if (incident.ack === id) {
          incident.ack = null;
          incident.backup = now;
        }
        for (let job in incident.tasks)
          if (incident.tasks[job] === id) delete incident.tasks[job];
      }
      log(c, m.name + " · Guest access ended", now);
      continue;
    }
    if (m.linkUntil <= now) delete m.link;
    if (m.boxAt && now - m.boxAt > 3600000) delete m.boxes;
    if (m.until && m.until <= now) {
      m.until = 0;
      m.mode = modes[0];
      delete m.pos;
      delete m.boxes;
    }
    if (m.pos && now - m.pos.at > 3600000) delete m.pos;
    if (m.session && now >= m.session.due) {
      openCase(c, id, "Missed " + m.session.kind + " check-in", now);
      delete m.session;
    }
  }
  for (let x of c.cases)
    if (!x.end && !x.ack && x.backup && now >= x.backup) {
      log(
        c,
        x.name + " · Backup needed. No response yet.",
        now,
        true,
        c.members[c.members[x.person]?.backupTo]
          ? c.members[x.person].backupTo
          : null,
      );
      x.notes.unshift(c.events[0]);
      x.backup = 0;
    }
  c.cases = c.cases.filter((x) => !x.end || now - x.end < 86400000);
  c.events = c.events.filter((x) => now - x.at < 7 * 86400000);
}
export const jobs = [
  "Call",
  "Go to location",
  "Contact assistance",
  "Search nearby",
];
export function apply(c, id, b, now) {
  let m = c.members[id],
    who = m.name + " · ",
    other = Object.hasOwn(c.members, b.target) && c.members[b.target],
    x = c.cases.find((x) => x.id === b.case && !x.end);
  let note = (t) => {
    log(c, who + t, now);
    x.notes.unshift(c.events[0]);
    x.notes = x.notes.slice(0, 40);
  };
  switch (b.op) {
    case "read":
      break;
    case "mode":
      check(modes.includes(b.mode));
      delete m.pos;
      delete m.battery;
      delete m.boxes;
      delete m.boxAt;
      delete m.link;
      m.audience = Array.isArray(b.audience)
        ? b.audience
            .filter((u) => typeof u === "string" && Object.hasOwn(c.members, u))
            .slice(0, 15)
        : Object.keys(c.members);
      m.encrypted =
        !!b.encrypted && ["Journey", "Emergency only"].includes(b.mode);
      m.mode = b.mode;
      m.until = b.mode === "Journey" ? now + 60000 * minutes(b.minutes) : 0;
      break;
    case "backup":
      check(!b.target || (other && b.target !== id));
      m.backupTo = b.target || null;
      check(["", "sms", "call"].includes(b.channel || ""));
      m.channel = b.channel || "";
      break;
    case "publicKey":
      check(typeof b.key === "string" && /^[A-Za-z0-9+/]{43}=$/.test(b.key));
      m.key = b.key;
      break;
    case "travel":
      check(m.session && m.session.started === b.started, "Timer changed");
      check(
        [
          "Arrival detected",
          "Outside planned route",
          "No movement detected",
        ].includes(b.reason),
      );
      if (b.reason === "Arrival detected") {
        delete m.session;
        log(c, who + b.reason, now, true);
      } else if (!m.session[b.reason]) {
        m.session[b.reason] = true;
        log(c, who + b.reason + " · please check in", now, true);
      }
      break;
    case "pulse": {
      check(
        m.mode !== "Paused" && m.mode === b.mode,
        "Sharing preferences changed",
      );
      m.seen = now;
      if (Number.isInteger(b.battery) && b.battery >= 0 && b.battery <= 100) {
        if (b.battery <= 15 && !(m.battery <= 15))
          log(c, who + "Low battery", now);
        m.battery = b.battery;
      }
      if (b.boxes) {
        check(
          m.encrypted &&
            m.key &&
            ["Journey", "Emergency only"].includes(m.mode) &&
            (m.mode === "Journey" ||
              c.cases.some(
                (x) => x.person === id && !x.end && x.reason === "SOS",
              )),
        );
        check(Number.isFinite(b.at) && Math.abs(now - b.at) < 60000);
        if (!m.boxAt || b.at > m.boxAt) {
          m.boxes = {};
          m.boxAt = b.at;
          for (const [k, v] of Object.entries(b.boxes)) {
            check(
              (k === id || m.audience.includes(k)) &&
                c.members[k]?.key &&
                typeof v === "string" &&
                v.length < 640,
            );
            m.boxes[k] = v;
          }
        }
      }
      if (b.pos) {
        check(!m.encrypted, "Encrypted sharing required");
        let { lat, lng, at, accuracy } = b.pos;
        check(
          ["Approximate", "Journey"].includes(m.mode) ||
            (m.mode === "Emergency only" &&
              c.cases.some(
                (x) => x.person === id && !x.end && x.reason === "SOS",
              )),
        );
        check(
          [lat, lng, at, accuracy].every(Number.isFinite) &&
            Math.abs(lat) <= 90 &&
            Math.abs(lng) <= 180 &&
            accuracy >= 0 &&
            at <= now + 15000 &&
            now - at <= 60000,
        );
        if (!m.pos || at > m.pos.at)
          m.pos =
            m.mode === "Approximate"
              ? {
                  lat: +lat.toFixed(2),
                  lng: +lng.toFixed(2),
                  at,
                  accuracy: Math.max(1000, accuracy),
                }
              : {
                  lat,
                  lng,
                  at,
                  accuracy,
                  ...(Number.isFinite(b.pos.speed) && b.pos.speed >= 0
                    ? { speed: b.pos.speed }
                    : {}),
                  ...(Number.isFinite(b.pos.heading) && b.pos.heading >= 0
                    ? { heading: b.pos.heading }
                    : {}),
                };
      }
      break;
    }
    case "ok":
      m.ok = now;
      delete m.session;
      log(c, who + "Checked in", now);
      break;
    case "start":
      check(
        !m.session && m.mode !== "Paused",
        "Enable status sharing and finish any active timer first",
      );
      check(
        [
          "Walk",
          "Taxi",
          "Meeting",
          "Exercise",
          "Home",
          "Journey",
          "Caregiver walk",
        ].includes(b.kind),
      );
      m.session = {
        started: now,
        kind: b.kind,
        due: now + minutes(b.minutes) * 60000,
      };
      log(c, who + b.kind + " timer started", now);
      break;
    case "extend":
      check(m.session);
      m.session.due += 600000;
      log(c, who + "Added 10 minutes", now);
      break;
    case "cancel":
      check(m.session);
      delete m.session;
      log(c, who + "Timer cancelled", now);
      break;
    case "zone":
      check(m.mode !== "Paused");
      check(
        typeof b.eventId === "string" &&
          b.eventId.length === 36 &&
          Number.isFinite(b.at) &&
          Math.abs(now - b.at) < 3600000,
      );
      m.recent ??= [];
      if (m.recent.includes(b.eventId)) break;
      m.recent = [b.eventId, ...m.recent].slice(0, 40);
      if (now - b.at > 60000) who += "Delayed event · ";
      if (b.care && b.exit)
        openCase(c, id, "Caregiver alert · unexpected exit", now);
      else
        log(
          c,
          who +
            (b.exit ? "Left" : "Entered") +
            " an agreed zone" +
            (b.unusual ? " · outside usual hours" : "") +
            (b.exit ? " · two reliable readings" : ""),
          now,
          true,
        );
      break;
    case "sos":
      openCase(c, id, "SOS", now);
      break;
    case "missing":
      check(other);
      openCase(c, b.target, "Reported missing by " + m.name, now);
      break;
    case "ack":
      check(x);
      x.ack = id;
      note("Responding to " + x.name);
      break;
    case "task":
      check(x && jobs.includes(b.job));
      check(!x.tasks[b.job] || x.tasks[b.job] === id, "Already claimed");
      if (x.tasks[b.job]) {
        delete x.tasks[b.job];
        note("Backup needed for " + b.job);
        if (!Object.keys(x.tasks).length) x.ack = null;
      } else {
        x.tasks[b.job] = id;
        x.ack = id;
        note("Claimed " + b.job);
      }
      break;
    case "close":
      check(x);
      x.end = now;
      note("Resolved · " + clean(b.reason));
      if (c.members[x.person]?.mode === "Emergency only") {
        delete c.members[x.person].pos;
        delete c.members[x.person].boxes;
      }
      break;
    case "remove":
      check(
        other && (c.owner === id || id === b.target),
        "Only the owner can remove others",
      );
      check(
        !c.cases.some((x) => !x.end && x.person === b.target) ||
          id === b.target,
        "Active incident",
      );
      check(
        c.owner !== b.target ||
          Object.keys(c.members).length === 1 ||
          Object.entries(c.members).some(([k, u]) => k !== id && !u.expires),
        "Remove temporary guests first",
      );
      delete c.members[b.target];
      for (let u of Object.values(c.members)) {
        if (u.boxes) delete u.boxes[b.target];
        if (u.backupTo === b.target) delete u.backupTo;
      }
      for (let u of Object.values(c.members))
        if (u.audience) u.audience = u.audience.filter((k) => k !== b.target);
      if (c.owner === b.target)
        c.owner = Object.keys(c.members).find((k) => !c.members[k].expires);
      for (let a of c.cases) {
        if (a.ack === b.target) {
          a.ack = null;
          a.backup = now;
        }
        for (let job in a.tasks)
          if (a.tasks[job] === b.target) delete a.tasks[job];
      }
      log(c, other.name + " left the circle", now);
      break;
    default:
      throw Error("Unknown action");
  }
}
function minutes(n) {
  check(Number.isInteger(n) && n > 0 && n <= 480, "Choose 1–480 minutes");
  return n;
}
export function parseRule(sentence) {
  const m = sentence
    .toLowerCase()
    .match(/(?:before|se)\s*(\d{1,2})(?::(\d\d))?\s*(?:baje\s*)?(am|pm)?\b/);
  if (!m || !/before|pehle/.test(sentence.toLowerCase())) return "";
  let h = Number(m[1]),
    min = Number(m[2] || 0);
  if (min > 59 || h > 23 || (m[3] && (h < 1 || h > 12))) return "";
  if (m[3]) h = (h % 12) + (m[3] === "pm" ? 12 : 0);
  else if (h < 13) return "";
  return String(h).padStart(2, "0") + ":" + String(min).padStart(2, "0");
}
