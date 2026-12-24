import { check, member, make, apply, tick, log } from "./engine.js";
const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
export async function action(db, uid, b, now = Date.now()) {
  const id = await hash(uid),
    path = '$.members."' + id + '"';
  for (let tries = 0; tries < 5; tries++) {
    let row = await db
      .prepare(
        "SELECT * FROM circles WHERE json_type(data,?) IS NOT NULL LIMIT 1",
      )
      .bind(path)
      .first();
    if (!row) {
      if (b.op === "read") return { id };
      if (b.op === "create") {
        let c = make(id, b.name, b.title);
        let res = await db
          .prepare(
            "INSERT INTO circles(id,data) SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM circles WHERE json_type(data,?) IS NOT NULL)",
          )
          .bind(crypto.randomUUID(), JSON.stringify(c), path)
          .run();
        check(res.meta.changes, "Reload to see your circle");
        return { id, c };
      }
      check(
        b.op === "join" && typeof b.code === "string",
        "Create or join a circle first",
      );
      row = await db
        .prepare("SELECT * FROM circles WHERE invite=? AND expires>?")
        .bind(await hash(b.code.trim()), now)
        .first();
      check(row, "Invite invalid, used or expired");
    } else check(!["create", "join"].includes(b.op), "Already in a circle");
    let c = JSON.parse(row.data),
      invite = row.invite,
      expires = row.expires,
      code;
    tick(c, now);
    if (b.op === "join") {
      check(Object.keys(c.members).length < 15, "Circle full");
      let m = member(b.name);
      check(
        !Object.values(c.members).some(
          (a) => a.name.toLowerCase() === m.name.toLowerCase(),
        ),
        "Choose a distinct name",
      );
      c.members[id] = m;
      invite = null;
      log(c, m.name + " joined the circle", now);
    } else if (b.op === "invite") {
      check(id === c.owner, "Only the owner can invite");
      code = crypto.randomUUID();
      invite = await hash(code);
      expires = now + 1800000;
    } else apply(c, id, b, now);
    if (b.op === "remove") invite = null;
    let data = JSON.stringify(c);
    if (row.data !== data || invite !== row.invite) {
      let res = await (
        Object.keys(c.members).length
          ? db
              .prepare(
                "UPDATE circles SET data=?, invite=?, expires=?,rev=rev+1 WHERE id=? AND rev=? AND (json_type(data,?) IS NOT NULL OR NOT EXISTS (SELECT 1 FROM circles WHERE json_type(data,?) IS NOT NULL))",
              )
              .bind(data, invite, expires, row.id, row.rev, path, path)
          : db
              .prepare("DELETE FROM circles WHERE id=? AND rev=?")
              .bind(row.id, row.rev)
      ).run();
      if (!res.meta.changes) continue;
    }
    for (const [key, m] of Object.entries(c.members)) {
      if (key !== id) {
        if (!m.audience?.includes(id)) delete m.pos;
        delete m.audience;
        delete m.recent;
      }
    }
    return { id, c: c.members[id] ? c : null, code };
  }
  throw Error("Circle updated. Try again.");
}
