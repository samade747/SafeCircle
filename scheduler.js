import { tick } from "./engine.js";
import { notices, deliver } from "./alerts.js";
// The endpoint takes no input. A caller cannot set the clock, targets or content.
export async function sweep(env, ctx, now = Date.now()) {
  const db = env.DB;
  let lock = await db
    .prepare(
      "INSERT INTO sweep(id,last,cursor) VALUES (1,?,'') ON CONFLICT(id) DO UPDATE SET last=excluded.last WHERE last<=? RETURNING cursor",
    )
    .bind(now, now - 45000)
    .first();
  if (!lock) return;
  let { results } = await db
    .prepare("SELECT * FROM circles WHERE id>? ORDER BY id LIMIT 25")
    .bind(lock.cursor)
    .all();
  for (let row of results) {
    let c = JSON.parse(row.data),
      old = new Set(c.events.map((e) => e.id));
    tick(c, now);
    let recipients = notices(c, old, now);
    let data = JSON.stringify(c);
    if (data === row.data) continue;
    let change = await db
      .prepare("UPDATE circles SET data=?,rev=rev+1 WHERE id=? AND rev=?")
      .bind(data, row.id, row.rev)
      .run();
    if (change.meta.changes) deliver(env, ctx, recipients);
  }
  await db
    .prepare("UPDATE sweep SET cursor=? WHERE id=1 AND last=?")
    .bind(results.length === 25 ? results.at(-1).id : "", now)
    .run();
}
