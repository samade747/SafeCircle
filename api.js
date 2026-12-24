import { check, member, make, apply, tick, log } from "./engine.js";
import { subscription, notices } from "./alerts.js";
export const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
const pathFor = (id) => '$.members."' + id + '"';
export async function list(db, uid, now = Date.now()) {
  const path = pathFor(await hash(uid));
  const { results } = await db
    .prepare(
      "SELECT id,json_extract(data,'$.title') AS title FROM circles WHERE json_type(data,?) IS NOT NULL AND coalesce(json_extract(data,?),?)>? ORDER BY title LIMIT 100",
    )
    .bind(path, path + ".expires", now + 1, now)
    .all();
  return results;
}
export async function action(
  db,
  uid,
  b,
  now = Date.now(),
  notify = () => {},
  native = null,
) {
  const id = native ? native.member : await hash(uid),
    path = pathFor(id);
  const create = b.op === "create",
    join = b.op === "join";
  if (native) check(["pulse", "zone", "read", "sos"].includes(b.op));
  if (create) {
    const circle = crypto.randomUUID(),
      c = make(id, b.name, b.title);
    await db
      .prepare("INSERT INTO circles(id,data) VALUES(?,?)")
      .bind(circle, JSON.stringify(c))
      .run();
    return { id, c, circle };
  }
  for (let tries = 0; tries < 5; tries++) {
    let row;
    if (join) {
      check(typeof b.code === "string");
      row = await db
        .prepare("SELECT * FROM circles WHERE invite=? AND expires>?")
        .bind(await hash(b.code.trim()), now)
        .first();
      check(row, "Invite invalid, used or expired");
    } else {
      row = b.circle
        ? await db
            .prepare(
              "SELECT * FROM circles WHERE id=? AND json_type(data,?) IS NOT NULL",
            )
            .bind(b.circle, path)
            .first()
        : await db
            .prepare(
              "SELECT * FROM circles WHERE json_type(data,?) IS NOT NULL AND coalesce(json_extract(data,?),?)>? ORDER BY id LIMIT 1",
            )
            .bind(path, path + ".expires", now + 1, now)
            .first();
      if (!row) {
        check(!native && b.op === "read", "Circle access ended");
        return { id };
      }
    }
    let c = JSON.parse(row.data),
      invite = row.invite,
      expires = row.expires,
      code,
      link;
    let old = new Set(c.events.map((e) => e.id));
    tick(c, now);
    let m = c.members[id];
    if (native)
      check(
        m?.link &&
          m.link === native.digest &&
          m.linkUntil > now &&
          m.mode !== "Paused" &&
          !m.encrypted,
        "Device access ended",
      );
    if (join) {
      check(
        !m && Object.keys(c.members).length < 15,
        "Already joined or circle full",
      );
      m = member(b.name);
      check(
        !Object.values(c.members).some(
          (a) => a.name.toLowerCase() === m.name.toLowerCase(),
        ),
        "Choose a distinct name",
      );
      if (c.guestHours) m.expires = now + 3600000 * c.guestHours;
      delete c.guestHours;
      c.members[id] = m;
      invite = null;
      log(c, m.name + " joined the circle", now);
    } else if (!m) {
      check(b.op === "read", "Access expired");
    } else if (b.op === "invite") {
      check(id === c.owner, "Only the owner can invite");
      check([0, 1, 8, 24, 168].includes(b.hours ?? 0));
      c.guestHours = b.hours || 0;
      code = crypto.randomUUID();
      invite = await hash(code);
      expires = now + 1800000;
    } else if (b.op === "connect") {
      check(
        !m.encrypted && m.mode !== "Paused",
        "Select an unencrypted, active mode first",
      );
      link = crypto.randomUUID();
      m.link = await hash(link);
      m.linkUntil = now + 28800000;
      link = [row.id, id, link].join(".");
    } else if (b.op === "disconnect") {
      delete m.link;
      delete m.linkUntil;
    } else if (b.op === "subscribe") {
      let sub = subscription(b.sub);
      m.pushes = [
        sub,
        ...(m.pushes || []).filter((s) => s.endpoint !== sub.endpoint),
      ].slice(0, 3);
    } else if (b.op === "unsubscribe") {
      m.pushes = [];
    } else apply(c, id, b, now);
    if (b.op === "remove") invite = null;
    let recipients = notices(c, old, now),
      data = JSON.stringify(c);
    if (data !== row.data || invite !== row.invite) {
      let result = await (
        Object.keys(c.members).length
          ? db
              .prepare(
                "UPDATE circles SET data=?,invite=?,expires=?,rev=rev+1 WHERE id=? AND rev=?",
              )
              .bind(data, invite, expires, row.id, row.rev)
          : db
              .prepare("DELETE FROM circles WHERE id=? AND rev=?")
              .bind(row.id, row.rev)
      ).run();
      if (!result.meta.changes) continue;
      notify(recipients);
    }
    if (native)
      return {
        mode: m.mode,
        event:
          c.events.find((e) => e.alert && (!e.to || e.to === id))?.id || "",
        until: m.linkUntil,
      };
    for (let [key, u] of Object.entries(c.members)) {
      if (key === id) {
        u.registered = !!u.pushes?.length;
        u.linked = !!u.link;
      }
      if (u.boxes && u.boxes[id] && (key === id || u.audience?.includes(id)))
        u.sealed = u.boxes[id];
      delete u.boxes;
      delete u.pushes;
      delete u.link;
      delete u.recent;
      delete u.lastCall;
      if (key !== id) {
        if (!u.audience?.includes(id)) delete u.pos;
        delete u.audience;
        delete u.backupTo;
        delete u.channel;
        delete u.linkUntil;
      }
    }
    return { id, c: c.members[id] ? c : null, circle: row.id, code, link };
  }
  throw Error("Concurrent changes. Please retry.");
}
