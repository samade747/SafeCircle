import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { action } from "./api.js";
import { assess } from "./engine.js";
import worker from "./dist/server/index.js";
function database() {
  let sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("drizzle/0000_circles.sql", "utf8"));
  sql.exec(readFileSync("drizzle/0001_schedule.sql", "utf8"));
  const db = {
    prepare(q) {
      let s = sql.prepare(q);
      return {
        bind(...params) {
          return {
            first: () => s.get(...params),
            all: () => ({ results: s.all(...params) }),
            run: () => ({ meta: s.run(...params) }),
          };
        },
      };
    },
  };
  return db;
}
function setup() {
  let db = database();
  return (uid, op = "read", rest = {}, at = 100000) =>
    action(db, uid, { ...rest, op }, at);
}
async function circle() {
  let a = setup();
  await a("1", "create", { name: "A", title: "Family" });
  let { code } = await a("1", "invite");
  await a("2", "join", { code, name: "B" });
  return { a, code };
}
test("anonymous API requests denied and home loads", async () => {
  assert.equal(
    (await worker.fetch(new Request("https://example.org/api"))).status,
    401,
  );
  assert.match(
    await (await worker.fetch(new Request("https://example.org/"))).text(),
    /SafeCircle/,
  );
});
test("one use, private state, owner role, removal", async () => {
  let { a, code } = await circle();
  await assert.rejects(a("3", "join", { code, name: "C" }));
  assert.equal((await a("3")).c, undefined);
  await assert.rejects(a("2", "invite"));
  let { id } = await a("2");
  await a("1", "remove", { target: id });
  assert.equal((await a("2")).c, undefined);
});
test("server enforces location modes and expiry", async () => {
  let { a } = await circle(),
    pos = { lat: 12.345, lng: 12.345, at: 99999, accuracy: 4 };
  await assert.rejects(a("1", "pulse", { mode: "Status only", pos }));
  let { id } = await a("1", "mode", { mode: "Journey", minutes: 1 });
  await a("1", "pulse", { mode: "Journey", pos });
  assert.equal((await a("2")).c.members[id].pos.lat, 12.345);
  assert.equal((await a("2", "read", {}, 160000)).c.members[id].pos, undefined);
});
test("offline deadline, backup, task race and resolution", async () => {
  let { a } = await circle();
  await a("1", "start", { kind: "Walk", minutes: 1 });
  let { c } = await a("2", "read", {}, 160001);
  assert.equal(c.cases.length, 1);
  assert.match((await a("2", "read", {}, 220002)).c.events[0].msg, /Backup/);
  let b = { case: c.cases[0].id, job: "Call" };
  let res = await Promise.allSettled(
    ["1", "2"].map((i) => a(i, "task", b, 220003)),
  );
  assert.equal(res.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(
    (await a("2", "close", { ...b, reason: "Called" }, 220004)).c.cases[0].end,
    220004,
  );
});
test("GPS accuracy, duplicates and high risk", () => {
  let z = { lat: 0, lng: 0, r: 100, state: "inside" },
    p = { lat: 0, lng: 0.001, accuracy: 50, at: 1 };
  assert.equal(assess(z, p, 1), "uncertain");
  p.lng = 0.003;
  assert.equal(assess(z, { ...p, at: 2 }, 2), "checking");
  assert.equal(assess(z, { ...p, at: 3 }, 3), "outside");
  assert.equal(assess(z, { ...p, at: 4 }, 4), undefined);
  assert.equal(
    assess({ ...z, care: true, state: "inside" }, { ...p, at: 5 }, 5),
    "outside",
  );
});
test("SOS inside a zone with sharing paused", async () => {
  let { a } = await circle();
  await a("1", "mode", { mode: "Paused" });
  await a("1", "sos");
  assert.equal((await a("2")).c.cases[0].reason, "SOS");
});
import { JSDOM } from "jsdom";
test("render bundled dashboard and run alert drill", async () => {
  const get = async (path) =>
    (await worker.fetch(new Request("https://example.org/" + path))).text();
  const dom = new JSDOM(await get(""), {
    url: "https://example.org",
    runScripts: "outside-only",
  });
  const w = dom.window;
  w.fetch = async () => ({ ok: true, json: async () => ({ anonymous: true }) });
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.setInterval = () => 0;
  try {
    w.eval(await get("app.js"));
    const doc = w.document;
    const click = async (a) => {
      doc.querySelector('[data-a="' + a + '"]').click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    };
    assert.equal(doc.querySelectorAll(".person").length, 4);
    await click("demo");
    await click("simulate:care");
    assert.match(doc.querySelector(".incident").textContent, /Caregiver/);
    await click("sos");
    await click("send");
    assert.equal(doc.querySelectorAll(".incident").length, 2);
    await click("Safe zones");
    assert.match(doc.querySelector("#content").textContent, /School/);
  } finally {
    dom.window.close();
  }
});
test("selected recipients and replay of offline event", async () => {
  const { a } = await circle();
  await a("1", "mode", { mode: "Journey", minutes: 5, audience: [] });
  const { id } = await a("1", "pulse", {
    mode: "Journey",
    pos: { lat: 34, lng: 75, at: 99000, accuracy: 15 },
  });
  assert.equal((await a("2")).c.members[id].pos, undefined);
  const b = { exit: true, eventId: crypto.randomUUID(), at: 99999 };
  await a("1", "zone", b);
  await a("1", "zone", b);
  assert.equal(
    (await a("2")).c.events.filter((x) => x.msg.includes("Left")).length,
    1,
  );
});
test("bilingual schedule suggestions require explicit time", async () => {
  const { parseRule } = await import("./engine.js");
  assert.equal(parseRule("alert before 2 pm"), "14:00");
  assert.equal(parseRule("school se 2 baje pm se pehle"), "14:00");
  assert.equal(parseRule("before 2"), "");
});
import { hash, list } from "./api.js";
import { sweep } from "./scheduler.js";
import { pair, seal, unseal } from "./private.js";
import { travel, observe, scheduled, nearest } from "./travel.js";
import { subscription, sendPush, fallback } from "./alerts.js";
import { createECDH, randomBytes } from "node:crypto";
test("circles remain separate, including on stale tab and guest expiry", async () => {
  let db = database(),
    a = (u, b, t = 100000) => action(db, u, b, t);
  let left = await a("1", { op: "create", name: "Amy", title: "A" });
  let right = await a("1", { op: "create", name: "Amy", title: "B" });
  assert.equal((await list(db, "1")).length, 2);
  let { code } = await a("1", { op: "invite", hours: 1, circle: right.circle });
  let guest = await a("2", { op: "join", code, name: "Bob" });
  await assert.rejects(a("2", { op: "sos", circle: left.circle }));
  await a("2", { op: "sos", circle: right.circle });
  assert.equal(
    (await a("1", { op: "read", circle: left.circle })).c.cases.length,
    0,
  );
  assert.equal(
    (await a("2", { op: "read", circle: right.circle }, 3700001)).c,
    null,
  );
  assert.equal((await list(db, "2", 3700001)).length, 0);
  assert.ok(guest.c.members[guest.id].expires);
});
test("scheduled tick without visiting circle handles missed check-in and one designated escalation", async () => {
  const DB = database(),
    a = (uid, b) => action(DB, uid, b, 100000);
  let row = await a("1", { op: "create", name: "Alex", title: "Group" });
  let { id } = await a("2", {
    op: "join",
    name: "Beth",
    code: (await a("1", { op: "invite" })).code,
  });
  await a("1", { op: "backup", target: id });
  await a("1", { op: "start", minutes: 1, kind: "Home" });
  for (let t of [160001, 160002, 220002, 280003]) await sweep({ DB }, {}, t);
  const c = JSON.parse(
    DB.prepare("select data from circles where id=?").bind(row.circle).first()
      .data,
  );
  assert.equal(c.cases.length, 1);
  assert.equal(c.events.filter((e) => e.to === id).length, 1);
});
test("device cannot manage the circle or read family data and is revocable", async () => {
  const db = database(),
    a = (b) => action(db, "A", b, 1);
  const { circle, id } = await a({ op: "create", title: "Trip", name: "Ann" });
  let { link } = await a({ op: "connect" });
  let n = { member: id, digest: await hash(link.split(".")[2]) };
  let device = (op) => action(db, null, { op, circle }, 2, undefined, n);
  assert.equal((await device("read")).c, undefined);
  await assert.rejects(device("invite"));
  await device("sos");
  await a({ op: "disconnect" });
  await assert.rejects(device("read"));
});
test("encrypted position only opens on selected device and expires", async () => {
  const storage = { getItem() {}, setItem() {} };
  const alice = pair(storage),
    bob = pair(storage),
    guest = pair(storage);
  const { a } = await circle();
  let { id } = await a("1", "publicKey", { key: alice.key }),
    target = (await a("2", "publicKey", { key: bob.key })).id;
  await a("1", "mode", {
    mode: "Journey",
    minutes: 1,
    audience: [target],
    encrypted: true,
  });
  const pos = { lat: 15, lng: 67, at: 100000, accuracy: 8 };
  await assert.rejects(a("1", "pulse", { mode: "Journey", pos }));
  await a("1", "pulse", {
    mode: "Journey",
    boxes: seal(pos, { [target]: bob.key }, alice.secret),
    at: pos.at,
  });
  const m = (await a("2")).c.members[id];
  assert.equal(m.pos, undefined);
  assert.equal(m.boxes, undefined);
  assert.deepEqual(unseal(m.sealed, alice.key, bob.secret), pos);
  assert.equal(unseal(m.sealed, alice.key, guest.secret), undefined);
  assert.equal(
    (await a("2", "read", {}, 160001)).c.members[id].sealed,
    undefined,
  );
});
test("arrival, corridor departure, time windows and learned hour changes", () => {
  const plan = {
    from: { lat: 0, lng: 0 },
    via: [],
    dest: { lat: 0, lng: 1, r: 100 },
    corridor: 250,
  };
  const check = (lat, lng, at) =>
    travel(plan, { lat, lng, accuracy: 20, at }, at);
  check(0.1, 0.5, 1);
  assert.equal(check(0.1, 0.5, 2), "Outside planned route");
  check(0, 1, 3);
  assert.equal(check(0, 1, 4), "Arrival detected");
  let z = { after: "21:00", before: "05:00" },
    d = new Date(2026, 0, 1, 23, 0);
  assert.equal(scheduled(z, d), true);
  for (let i = 0; i < 5; i++) observe(z, true, d);
  d.setHours(10);
  assert.equal(scheduled(z, d), false);
  assert.equal(observe(z, true, d), true);
});
test("inactivity requires continuous readings and nearby suggestions exclude stale points", () => {
  let plan = { idle: 5 },
    p = { lat: 0, lng: 0, accuracy: 10, at: 1 };
  for (let i = 0; i < 5; i++) travel(plan, { ...p, at: i * 60000 }, i * 60000);
  assert.equal(
    travel(plan, { ...p, at: 300000 }, 300000),
    "No movement detected",
  );
  assert.equal(
    nearest(
      { members: { a: { pos: p }, b: { pos: { ...p, at: -500000 } } } },
      { person: "a" },
      1,
    ),
    null,
  );
});
test("Web Push payload and verified carrier fallback use mocked transports", async () => {
  let key = createECDH("prime256v1"),
    receiver = createECDH("prime256v1");
  const env = {
    PUSH_PUBLIC: key.generateKeys().toString("base64url"),
    PUSH_SECRET: key.getPrivateKey().toString("base64url"),
  };
  let sub = {
    endpoint: "https://fcm.googleapis.com/fcm/send/example",
    keys: {
      auth: randomBytes(16).toString("base64url"),
      p256dh: receiver.generateKeys().toString("base64url"),
    },
  };
  assert.throws(() =>
    subscription({ ...sub, endpoint: "https://example.org/test" }),
  );
  let orig = globalThis.fetch,
    calls = [];
  globalThis.fetch = async (url, payload) => {
    calls.push({ url, payload });
    return new Response(null, { status: 201 });
  };
  try {
    await sendPush(env, sub);
    assert.equal(calls[0].payload.headers["content-encoding"], "aes128gcm");
    await fallback(env, "1", "sms");
    assert.equal(calls.length, 1);
    let configured = {
      ...env,
      VERIFIED_CONTACTS: '{"1":"+12025550114"}',
      TWILIO_SID: "test",
      TWILIO_TOKEN: "test",
      TWILIO_FROM: "+12025550111",
    };
    await fallback(configured, "1", "call");
    await fallback(configured, "1", "sms");
    assert.match(calls[1].url, /Calls.json/);
    assert.match(calls[2].url, /Messages.json/);
  } finally {
    globalThis.fetch = orig;
  }
});
test("signed-in browser can create a second circle, switch and open safety controls", async () => {
  const DB = database(),
    uid = "mock signed-in visit";
  const a = await action(DB, uid, {
    op: "create",
    name: "Nadia",
    title: "Campus",
  });
  const b = await action(DB, uid, {
    op: "create",
    name: "Nadia",
    title: "Home",
  });
  const get = async (path) =>
    (await worker.fetch(new Request("https://example.org/" + path))).text();
  const dom = new JSDOM(await get(""), {
    url: "https://example.org/",
    runScripts: "outside-only",
  });
  const w = dom.window,
    doc = w.document;
  w.sessionStorage.activeSC = b.circle;
  w.fetch = async (path, init) =>
    worker.fetch(
      new Request("https://example.org" + path, {
        method: init.method,
        body: init.body,
        headers: { ...init.headers, "oai-authenticated-user-id": uid },
      }),
      { DB },
      { waitUntil() {} },
    );
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.setInterval = () => 0;
  const wait = () => new Promise((resolve) => setTimeout(resolve, 50));
  const click = async (a) => {
    doc.querySelector('[data-a="' + a + '"]').click();
    await wait();
  };
  try {
    w.eval(await get("app.js"));
    await wait();
    assert.equal(doc.querySelector("h1").textContent, "Home");
    await click("settings");
    await click("advanced");
    assert.ok(doc.querySelector("[data-a=link]"));
    await click("close");
    await click("manage");
    await click("circles");
    assert.ok(doc.querySelector('[data-a="switch:' + a.circle + '"]'));
  } finally {
    w.close();
  }
});
