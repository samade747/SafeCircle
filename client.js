import { propose, brief } from "./onboard.js";
import { scheduled, observe, travel, nearest } from "./travel.js";
import { pair, seal, unseal } from "./private.js";
let circle = sessionStorage.activeSC || "";
document.body.classList.toggle("large", localStorage.largeSC === "1");
import L from "leaflet";
import {
  ShieldCheck,
  LayoutGrid,
  MapPin,
  History,
  Bell,
  Plus,
  Minus,
  LocateFixed,
  Users,
  UserPlus,
  ChevronRight,
  CheckCheck,
  Route,
  HeartHandshake,
  Radio,
  LockKeyhole,
  Clock3,
  X,
  Settings2,
  Phone,
  Battery,
  Navigation,
  ShieldAlert,
  House,
  GraduationCap,
  Activity,
  Eye,
  Trash2,
  Copy,
  MapPinPlus,
  Map as MapIcon,
} from "lucide";
import { sample, town } from "./sample.js";
import { modes, jobs, parseRule, assess, apply, tick } from "./engine.js";
const $ = (q) => document.querySelector(q),
  D = $("dialog"),
  esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (x) => "&#" + x.charCodeAt(0) + ";");
const icon = (i, n = 20) =>
  '<svg width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85">' +
  i
    .map(
      ([tag, a]) =>
        "<" +
        tag +
        " " +
        Object.entries(a)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("") +
  "</svg>";
const btn = (a, t, i, cl = "") =>
    `<button type="button" class="${cl}" data-a="${a}">${i ? icon(i) : ""}${t}</button>`,
  time = (t) =>
    new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
  age = (t) =>
    !t
      ? "No update"
      : Date.now() - t < 60000
        ? "Just now"
        : Math.floor((Date.now() - t) / 60000) + " min ago";
let c = sample(),
  id = "me",
  demo = true,
  anonymous = false,
  tab = "Overview",
  map,
  layer,
  zoneLayer,
  watch,
  fix,
  battery,
  seq = 0,
  busy = false,
  geoStatus = "",
  toaster,
  selected,
  latest,
  online = true,
  account,
  obs = 0;
const mine = () => c.members[id],
  key = () => (demo ? "sc-practice" : "sc-" + id + "-" + circle);
const zones = () =>
  JSON.parse(localStorage.getItem(key()) || "null") ??
  (demo
    ? [
        { name: "Home", r: 335, lat: 37.78, lng: -122.427, state: "inside" },
        {
          name: "School",
          r: 285,
          lat: 37.772,
          lng: -122.414,
          state: "outside",
        },
      ]
    : []);
function save(z) {
  localStorage.setItem(key(), JSON.stringify(z));
}
function toast(s) {
  if (D.open) {
    let msg = document.createElement("div");
    msg.className = "show";
    msg.textContent = s;
    $("#modal").append(msg);
    setTimeout(() => msg.remove(), 4500);
  }
  $("#toast").textContent = s;
  $("#toast").className = "show";
  clearTimeout(toaster);
  toaster = setTimeout(() => ($("#toast").className = ""), 4500);
}
function modal(title, html) {
  $("#modal").innerHTML =
    `<div class="row"><h2>${esc(title)}</h2>${btn("close", "Close", X, "solo")}</div>` +
    html;
  if (!D.open) D.showModal();
}
const avatar = (m) =>
  `<span class="avatar" style="--color:${m.color || "#425bec"}">${m.pic ? `<img alt="" src="/${m.pic}.jpg">` : esc(m.name[0].toUpperCase())}</span>`;
const field = (name, label, extra = "") =>
  `<label>${label}<input name="${name}" ${extra} required></label>`;
const select = (name, label, list, value) =>
  `<label>${label}<select name="${name}">${list.map((x) => "<option " + (x === value ? "selected" : "") + ">" + esc(x) + "</option>").join("")}</select></label>`;
const form = (op, html, submit) =>
  `<form data-op="${op}">${html}<button class="primary">${submit}</button></form>`;
const duration = field(
  "minutes",
  "Minutes",
  'type="number" min="1" max="480" value="30"',
);
function fit() {
  let coords = Object.values(c.members)
    .filter((m) => m.pos)
    .map((m) => [m.pos.lat, m.pos.lng]);
  if (demo) {
    map.setView([37.78, -122.421], map.getSize().x < 570 ? 13 : 14);
  } else if (coords.length)
    map.fitBounds(coords, { padding: [55, 60], maxZoom: 15 });
  else if (fix) map.setView([fix.lat, fix.lng], 15);
  else map.setView([25, 15], 2);
}
function init() {
  if (map) map.remove();
  map = L.map("map", {
    zoomControl: false,
    attributionControl: !demo,
    minZoom: demo ? 13 : 2,
    maxZoom: demo ? 16 : 18,
    scrollWheelZoom: false,
  });
  if (demo) {
    let bounds = [
      [37.751, -122.473],
      [37.809, -122.369],
    ];
    L.imageOverlay(town(), bounds).addTo(map);
    map.setMaxBounds(bounds);
  } else
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
  fit();
  layer = L.layerGroup().addTo(map);
  zoneLayer = L.layerGroup().addTo(map);
  map.on("click", (e) => {
    if (selected) {
      selected = false;
      zoneForm(e.latlng.lat, e.latlng.lng);
    }
  });
  $("#controls").innerHTML =
    btn("plus", "Zoom in", Plus, "solo") +
    btn("minus", "Zoom out", Minus, "solo") +
    btn("fit", "Fit members", LocateFixed, "solo");
}
function plot() {
  layer.clearLayers();
  zoneLayer.clearLayers();
  for (let z of zones())
    L.circle([z.lat, z.lng], {
      radius: z.r,
      color: "#4962ee",
      weight: 2,
      dashArray: "5 5",
      fillOpacity: 0.12,
    })
      .addTo(zoneLayer)
      .bindTooltip(esc(z.name));
  for (let [k, m] of Object.entries(c.members)) {
    let p = m.pos;
    if (!p) continue;
    if (p.accuracy > 100)
      L.circle([p.lat, p.lng], { radius: p.accuracy, weight: 1 }).addTo(layer);
    L.marker([p.lat, p.lng], {
      title: m.name,
      icon: L.divIcon({
        className: "pin",
        iconSize: [46, 54],
        iconAnchor: [23, 49],
        html: `<div style="--col:${m.color || "#435def"}">${avatar(m)}</div><b>${k === id ? "You" : esc(m.name)}</b>`,
      }),
    })
      .addTo(layer)
      .on("click", () => profile(k));
  }
  if (!demo && fix && !mine().pos)
    L.circleMarker([fix.lat, fix.lng], {
      radius: 8,
      fillOpacity: 1,
      color: "white",
      fillColor: "#455bf3",
    })
      .bindTooltip("You · private")
      .addTo(layer);
}
function incident(x) {
  return `<section class="incident"><div class="row"><strong>${icon(ShieldAlert)} ${esc(x.name)} · ${esc(x.reason)}</strong>${btn("case:" + x.id, "Respond", null, "red")}</div><p>${x.ack ? esc(c.members[x.ack]?.name) + " is responding" : "No confirmed responder"} · ${time(x.at)}</p></section>`;
}
function render() {
  const me = mine(),
    list = Object.entries(c.members),
    active = c.cases.filter((x) => !x.end);
  $("#bar").innerHTML =
    `<button class="brand" data-a="Overview"><i>${icon(ShieldCheck, 25)}</i>SafeCircle</button><nav>${[
      ["Overview", LayoutGrid],
      ["Safe zones", MapPin],
      ["Activity", History],
    ]
      .map(([v, i]) => btn(v, v, i, v === tab ? "active" : ""))
      .join(
        "",
      )}</nav><div class="tools">${btn("sos", "SOS", Radio, "sos")}${btn("alerts", "Notifications", Bell, "solo bell" + (active.length ? " unread" : ""))}<button data-a="settings" aria-label="Profile and privacy">${avatar(me)}</button></div>`;
  $("#top").innerHTML =
    `<div class="row heading"><div class="title"><h1>${esc(tab === "Overview" ? c.title : tab)}</h1>${demo ? btn("demo", "Practice", null, "badge") : '<span class="badge">' + (online ? "Synced" : "Offline") + "</span>"}</div>${demo ? btn("account", "Start my circle", UserPlus, "primary") : btn("manage", "Manage circle", Users, "primary")}</div>` +
    active.map(incident).join("") +
    (me.session
      ? `<section class="timer">${icon(Clock3)} ${esc(me.session.kind)} · Check in by ${time(me.session.due)} ${btn("check", "Check in")}${btn("extend", "+10 min")}${btn("cancel", "Cancel")}</section>`
      : "");
  $("#home").hidden = tab !== "Overview";
  $("#maplabel").innerHTML = selected
    ? "Tap map to place zone"
    : demo
      ? "Sample map"
      : watch != null
        ? "Location active"
        : "Circle map";
  $("#people").innerHTML =
    `<div class="row"><h2>Members <small>${list.length}</small></h2>${btn("manage", "Manage members", UserPlus, "solo")}</div>` +
    list
      .map(
        ([k, m]) =>
          `<button class="person" data-a="person:${k}">${avatar(m)}<span class="detail"><strong>${esc(m.name)}${k === id ? " <em>(You)</em>" : ""}</strong><span>${esc(m.place || m.mode)}</span></span><span class="meta">${m.battery != null ? "<span>" + icon(Battery, 17) + " " + m.battery + "%</span>" : ""}${age(m.seen)}</span>${icon(ChevronRight, 16)}</button>`,
      )
      .join("") +
    `<div class="privacy">${btn("settings", demo ? "Try privacy controls" : esc(me.mode), LockKeyhole)}${icon(ChevronRight, 17)}</div>`;
  $("#quick").innerHTML = [
    ["check", CheckCheck, "Check in", "Let everyone know you’re OK"],
    ["start", Route, "Safety timer", "Plan a trip or timed check-in"],
    [
      "care",
      HeartHandshake,
      "Caregiver mode",
      "Manage walks and missing alerts",
    ],
  ]
    .map(
      ([a, i, t, sub]) =>
        `<button data-a="${a}"><i>${icon(i, 25)}</i><span><strong>${t}</strong><span>${sub}</span></span>${icon(ChevronRight, 18)}</button>`,
    )
    .join("");
  $("#content").innerHTML =
    tab === "Safe zones"
      ? `<section class="panel"><div class="row"><h2>My device</h2>${btn("add", "Add zone", MapPinPlus, "primary")}</div><p>Choose a place on the map to monitor on this device. Zone names and centers stay here. Members see entries and exits only.</p>${
          zones()
            .map(
              (z, i) =>
                `<div class="event">${icon(MapPin)}<div><strong>${esc(z.name)}</strong><p>${z.r} m · ${z.care ? "Caregiver" : "Standard"} · ${esc(z.status || z.state || "Awaiting GPS")} ${z.before ? "· Before " + esc(z.before) : ""}</p></div>${btn("delete:" + i, "Delete", Trash2, "solo")}</div>`,
            )
            .join("") || "No zones yet."
        }${btn("settings", "Location controls", Settings2)}</section>`
      : tab === "Activity"
        ? history()
        : demo
          ? `<div class="hint">Practice circle · Fictional locations and members. No alerts leave this browser. ${btn("demo", "Run a scenario")}</div>`
          : `<div class="hint">${esc(geoStatus || "Location off on this device")} · ${btn("settings", "Sharing controls")} ${btn("notify", "Enable notifications", Bell)}</div>`;
  $("#fine").innerHTML =
    "CodeStorm beta · Keep this page open for monitoring and alerts. In danger, call local emergency services.";
  if (tab === "Overview") {
    map.invalidateSize();
    plot();
  }
}
function history() {
  return (
    '<section class="panel"><h2>Circle activity</h2>' +
    c.events
      .map(
        (e) =>
          `<div class="event">${icon(Activity)}<div>${esc(e.msg)}<p>${new Date(e.at).toLocaleDateString()} · ${time(e.at)}</p></div></div>`,
      )
      .join("") +
    (c.events.length ? "" : "No events yet.") +
    "</section>"
  );
}
function profile(k) {
  const m = c.members[k],
    p = m.pos;
  modal(
    m.name,
    `<p>${esc(m.place || m.mode)} · ${age(m.seen)}</p><p>${p ? "Last point at " + time(p.at) + " · accuracy ±" + Math.ceil(p.accuracy) + " m" : "Location unavailable"}${m.ok ? " · Checked in " + time(m.ok) : ""}</p>` +
      (p && Number.isFinite(p.speed)
        ? "<p>" +
          Math.round(p.speed * 3.6) +
          " km/h " +
          (Number.isFinite(p.heading) ? Math.round(p.heading) + "°" : "") +
          "</p>"
        : "") +
      (m.session ? "<p>Next check-in " + time(m.session.due) + "</p>" : "") +
      (p ? btn("focus:" + k, "Show on map", MapIcon, "primary") : "") +
      (k === id
        ? btn("settings", "My privacy", Settings2)
        : btn("missing:" + k, "Report missing", ShieldAlert, "danger")),
  );
}
function response(x) {
  if (!x || x.end) {
    D.close();
    return;
  }
  modal(
    x.name + " · " + x.reason,
    summary(x) +
      btn("brief:" + x.id, "On-device AI recap") +
      '<p id="brief"></p>' +
      `<p>Contact local emergency services if needed. For a missing person, start searching immediately. A phone may have been left behind.</p>${btn("ack:" + x.id, "I’m responding", CheckCheck, "primary")}${c.members[x.person] ? btn("person:" + x.person, "Last update", MapPin) : ""}${jobs.map((j, i) => btn("task:" + x.id + ":" + i, j + " · " + (x.tasks[j] === id ? "Release" : esc(c.members[x.tasks[j]]?.name || "Claim")), null, "job")).join("")}<p>Unanswered alerts repeat once after one minute while a member is connected.</p>${x.notes.map((e) => "<p>" + time(e.at) + " " + esc(e.msg) + "</p>").join("")}${form("resolve", '<input type="hidden" name="case" value="' + x.id + '">' + field("reason", "How was safety confirmed?", 'maxlength="48"'), "Resolve incident")}`,
  );
}
function localPair() {
  return pair(localStorage, key() + "-device");
}
function decode(view) {
  if (!demo && Object.values(view.members).some((m) => m.sealed)) {
    const { secret } = localPair();
    for (let m of Object.values(view.members))
      if (m.sealed) {
        const point = unseal(m.sealed, m.key, secret);
        if (point && point.at === m.boxAt) m.pos = point;
      }
  }
  return view;
}
function encryptedPoint(pos) {
  let peers = {},
    keys = localPair(),
    trusted = JSON.parse(localStorage.getItem(key() + "trusted") || "{}");
  if (mine().key !== keys.key) throw Error("Register this device key first");
  for (let k of [id, ...mine().audience]) {
    let pk = c.members[k]?.key;
    if (!pk || (k !== id && trusted[k] !== pk))
      throw Error("Review recipient keys in privacy");
    peers[k] = pk;
  }
  return { boxes: seal(pos, peers, keys.secret), at: pos.at };
}
async function notifications() {
  if (
    !window.PushManager ||
    !navigator.serviceWorker ||
    !window.Notification ||
    !account.pushKey
  )
    throw Error(
      "Push unavailable. On iOS install the app on your home screen first.",
    );
  if ((await Notification.requestPermission()) !== "granted")
    throw Error("Notification permission denied");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: account.pushKey,
    }));
  await sync({ op: "subscribe", sub: sub.toJSON() });
  D.close();
  toast("Push enabled for this circle");
}
function advanced() {
  const m = mine();
  modal(
    "Safety controls",
    "<h3>Backup contact</h3><p>When an incident is unacknowledged for a minute, the next check sends a reminder to your designated backup or the circle.</p>" +
      form(
        "backup",
        '<label>Backup<select name="target"><option value="">Entire circle</option>' +
          Object.entries(c.members)
            .filter(([k]) => k !== id)
            .map(
              ([k, v]) =>
                '<option value="' +
                k +
                '" ' +
                (k === m.backupTo ? "selected" : "") +
                ">" +
                esc(v.name) +
                "</option>",
            )
            .join("") +
          "</select></label>" +
          (account?.carrier
            ? select(
                "channel",
                "When I receive a backup alert, also contact my verified number by",
                ["", "sms", "call"],
                m.channel,
              )
            : "<p>Automatic text and voice fallback unavailable for this account.</p>"),
        "Save backup",
      ) +
      "<hr><h3>Accessible controls</h3>" +
      btn(
        "power",
        localStorage.powerSC === "1"
          ? "Use precise GPS"
          : "Use lower-power GPS",
      ) +
      btn("large", "Toggle large controls", Eye) +
      btn("voice", "Voice commands", Radio) +
      btn("assist", "Safety guide", HeartHandshake) +
      "<p>Voice input may use your browser provider. Say “check in”, “help”, “madad” or “timer” to open controls.</p>" +
      form(
        "pin",
        field(
          "pin",
          "Local duress code (4–8 digits)",
          'type=password pattern="[0-9]{4,8}" autocomplete=off',
        ) +
          "<p>Using this code during check-in sends SOS instead. The incident is visible on your screen and to your circle. No stealth guarantee.</p>",
        "Save code",
      ) +
      btn("clearPin", "Remove code") +
      "<p>Optional shortcut sends SOS immediately after three quick taps on the SafeCircle logo. Your circle and dashboard will show the alert.</p>" +
      btn(
        "quickHelp",
        localStorage.getItem(key() + "quick") === "yes"
          ? "Disable triple tap"
          : "Enable triple tap",
      ) +
      (!demo
        ? "<hr><h3>Device alerts</h3>" +
          btn("notify", "Enable push", Bell) +
          btn("unsub", "Disable my pushes for this circle") +
          "<h3>Android companion</h3><p>Pair this circle for eight hours. The companion can send zone events and SOS, report positions under active sharing permissions and check for new alert IDs. Saving privacy revokes it.</p>" +
          btn("link", "Pair Android", Phone) +
          (m.linked ? btn("unlink", "Revoke device") : "") +
          "<h3>Encrypted location</h3><p>Register one browser per person. Compare keys directly before selecting recipients. A new key replaces your earlier browser key. Keys are stored in this browser and cannot be recovered after clearing storage.</p>" +
          btn("register", "Register this browser") +
          Object.values(c.members)
            .map(
              (u) =>
                '<p class="break">' +
                esc(u.name) +
                " · " +
                esc(u.key || "No key") +
                "</p>",
            )
            .join("")
        : ""),
  );
}
function guide() {
  modal(
    "Safety guide · رہنمائی",
    '<p>In danger, call local emergency services first. SOS only contacts your circle. For a missing person, start a search immediately.</p><p lang="ur" dir="rtl">خطرے کی صورت میں مقامی ایمرجنسی سروس کو فوراً کال کریں۔ ایس او ایس صرف آپ کے گروپ کو اطلاع دیتا ہے۔ اگر کوئی لاپتہ ہے تو فوراً تلاش شروع کریں۔</p><p>Khatre mein foran local emergency service ko call karein. SOS sirf aap ke circle ko ittila deta hai.</p>' +
      contact() +
      btn("sos", "SOS", Radio, "red"),
  );
}
function tripFields() {
  let options = zones()
    .map((z, i) => '<option value="' + i + '">' + esc(z.name) + "</option>")
    .join("");
  return (
    '<details><summary>Arrival, route and inactivity checks</summary><p>Requires active GPS. When two reliable readings are inside your destination, the timer ends. A phone arriving does not confirm personal safety.</p><label>Destination<select name="dest"><option value="">No automatic arrival</option>' +
    options +
    '</select></label><label>Optional waypoint<select name="via"><option value="">Direct line</option>' +
    options +
    '</select></label><label>Alert outside a straight-line corridor<select name="corridor"><option value="">Off</option><option value="250">250 m</option><option value="500">500 m</option><option value="1000">1 km</option></select></label><label>Inactivity reminder<select name="idle"><option value="">Off</option><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="30">30 minutes</option></select></label></details>'
  );
}
let trip,
  pending = false;
async function checkTravel() {
  if (
    !trip ||
    pending ||
    !mine().session ||
    mine().session.started !== trip.started
  )
    return;
  const reason = travel(trip, fix, Date.now());
  if (!reason) return;
  pending = true;
  try {
    await sync({ op: "travel", reason, started: trip.started });
    if (reason === "Arrival detected") trip = null;
    else if (reason === "Outside planned route") trip.warned = true;
    else trip.still = true;
    toast(reason);
  } catch {
    toast("Travel update not confirmed");
  } finally {
    pending = false;
  }
}
function summary(x) {
  const near = nearest(c, x, Date.now());
  return (
    "<p>" +
    esc(x.name) +
    " · " +
    Math.floor((Date.now() - x.at) / 60000) +
    " min since alert · " +
    Object.keys(x.tasks).length +
    " of " +
    jobs.length +
    " tasks claimed. " +
    (x.ack
      ? esc(c.members[x.ack]?.name) + " responded."
      : "No response confirmed.") +
    "</p>" +
    (near
      ? "<p>Closest recent shared position belongs to " +
        esc(near.name) +
        " (about " +
        Math.round(near.d) +
        " m away). Check availability.</p>"
      : "")
  );
}
async function pinDigest(pin) {
  let raw = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  let buf = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(key()),
      iterations: 600000,
      hash: "SHA-256",
    },
    raw,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function settings() {
  modal(
    "Privacy & location",
    `${btn("advanced", "Safety controls", Settings2, "primary")}<p>All current and future circle members can see check-ins, incidents and timers. Events last up to 7 days. Pausing leaves active timers armed.</p>
 <p>Status only shares no coordinates. Approximate rounds to 0.01°. Journey shares precise points until expiry. Emergency only shares precise points during your own SOS. Paused stops automatic updates.</p>
 ${form(
   "mode",
   select("mode", "Circle visibility", modes, mine().mode) +
     "<strong>Who may see your location?</strong>" +
     Object.entries(c.members)
       .filter(([k]) => k !== id)
       .map(
         ([k, u]) =>
           `<label><input type="checkbox" name="audience" value="${k}" ${mine().audience?.includes(k) ? "checked" : ""}> ${esc(u.name)}</label>`,
       )
       .join("") +
     "<p>New members are excluded until selected. Circle alerts still go to everyone.</p>" +
     duration +
     (!demo
       ? "<label><input type=checkbox name=encrypted " +
         (mine().encrypted ? "checked" : "") +
         "> End-to-end encrypt precise points</label><p>Journey or Emergency only. Register and verify keys under Safety controls first. Saving revokes Android access.</p>"
       : "") +
     "<p>Minutes apply to Journey only. Last points expire within an hour of inactivity when synced. OpenStreetMap receives map tile requests.</p>",
   "Save privacy",
 )}
 <hr><p>Enable GPS separately to monitor this device’s zones. Active monitoring shares battery if available, update times and zone crossings. Keep this tab active.</p>
 ${demo ? btn("demo", "Practice scenarios", Radio) : btn("gps", watch != null ? "Stop GPS" : "Enable GPS", Navigation, "primary")}
 ${btn("contact", "Set local call / SMS number", Phone)}
 ${!demo ? btn("signout", "Sign out") : ""}`,
  );
}
function contact() {
  let n = localStorage.getItem(key() + "phone");
  return n && /^\+?\d{6,15}$/.test(n)
    ? `<div class="row"><a href="tel:${n}">Call contact</a><a href="sms:${n}?body=I%20need%20help">Text contact</a></div>`
    : btn("contact", "Set local contact", Phone);
}
function zoneForm(lat, lng) {
  modal(
    "New safe zone",
    form(
      "zoneForm",
      `<input type=hidden name=lat value="${lat}"><input type=hidden name=lng value="${lng}">` +
        field("name", "Zone name", 'maxlength="40"') +
        field(
          "r",
          "Radius in meters",
          "type=number value=300 min=100 max=10000",
        ) +
        '<label>Optional rule in English or Roman Urdu<input name="words" maxlength="100" placeholder="Alert before 2 pm"></label><p>Try “2 pm” with “before”, or “school se 2 baje pm se pehle”. Review the proposed time below.</p>' +
        btn("parse", "Suggest time", Clock3) +
        btn("propose", "On-device AI suggestion") +
        "<label>Alert after (optional)<input type=time name=after></label><label>Only alert before (optional, device time)<input type=time name=before></label><details><summary>Days of week · default every day</summary>" +
        ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
          .map(
            (d, i) =>
              '<label><input name=days type=checkbox value="' +
              i +
              '">' +
              d +
              "</label>",
          )
          .join("") +
        "</details><label><input type=checkbox name=care> Caregiver alert on first reliable exit</label><p>While monitoring, your circle will see entry and exit events without the zone name. Enable GPS in privacy settings.</p>",
      "Agree and save",
    ),
  );
}
function accountForm() {
  modal(
    "Start your circle",
    anonymous
      ? `<p>Sign in to create a family circle or redeem an invitation. Practice data stays separate.</p><a class="primary" target="_top" href="/signin-with-chatgpt?return_to=/">Sign in with ChatGPT</a>`
      : account
        ? form(
            "create",
            field("name", "Your display name", 'maxlength="48"') +
              field("title", "Circle name", 'value="My family" maxlength="48"'),
            "Create private circle",
          ) +
          "<hr><h3>Have an invitation?</h3>" +
          form(
            "join",
            field("name", "Your display name", 'maxlength="48"') +
              field("code", "Single-use invite code"),
            "Join circle",
          )
        : "<p>Checking sign-in. If unavailable, reconnect and retry.</p>" +
          btn("retry", "Retry"),
  );
}
async function api(b) {
  let r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Circle": "1" },
    body: JSON.stringify({ ...b, circle }),
    signal: AbortSignal.timeout(10000),
  });
  let v = await r.json();
  if (v.anonymous) {
    anonymous = true;
    if (!demo) {
      stop();
      location.reload();
      throw Error("Sign in again");
    }
    return v;
  }
  if (!r.ok) throw Error(v.error || "Sync failed");
  return v;
}
async function sync(b, quiet = false) {
  if (demo) {
    tick(c, Date.now());
    apply(c, id, b, Date.now());
    render();
    return;
  }
  let n = ++seq;
  try {
    let v = await api(b);
    if (!v.c) {
      stop();
      localStorage.removeItem(key() + "queue");
      location.reload();
      return;
    }
    if (n < obs) return v;
    obs = n;
    online = true;
    let e = v.c.events[0];
    if (e && e.id !== latest && quiet) {
      toast(e.msg);
      if (!mine().registered && window.Notification?.permission === "granted")
        try {
          new Notification("SafeCircle · New circle activity");
        } catch {}
    }
    latest = e?.id;
    c = decode(v.c);
    if (mine().mode === "Paused") {
      stop();
      queue = [];
      localStorage.removeItem(key() + "queue");
    }
    render();
    return v;
  } catch (e) {
    if (quiet) {
      online = false;
      render();
    }
    throw e;
  }
}
async function boot() {
  try {
    account = await api({ op: "read" });
    if (!account.c && circle && !account.anonymous) {
      circle = "";
      delete sessionStorage.activeSC;
      account = await api({ op: "read" });
    }
    if (account.c) {
      c = account.c;
      id = account.id;
      demo = false;
      circle = account.circle;
      sessionStorage.activeSC = circle;
      decode(c);
      D.close();
      queue = JSON.parse(localStorage.getItem(key() + "queue") || "[]");
      latest = c.events[0]?.id;
      init();
      render();
    }
    if (D.open && $("#modal h2").textContent === "Start your circle")
      accountForm();
  } catch {
    toast("Sync unavailable. Practice only.");
  }
}
function stop() {
  if (watch != null) navigator.geolocation.clearWatch(watch);
  watch = null;
  fix = null;
  geoStatus = "";
  lastPulse = 0;
}
let lastPulse = 0;
async function pulse() {
  if (demo || !fix || mine().mode === "Paused") return;
  let mode = mine().mode,
    precise =
      mode === "Journey" ||
      (mode === "Emergency only" &&
        c.cases.some((x) => !x.end && x.person === id && x.reason === "SOS"));
  let pos = precise
    ? fix
    : mode === "Approximate"
      ? {
          at: fix.at,
          lat: +fix.lat.toFixed(2),
          lng: +fix.lng.toFixed(2),
          accuracy: 1000,
        }
      : undefined;
  await sync(
    {
      op: "pulse",
      mode,
      ...(pos && mine().encrypted ? encryptedPoint(pos) : { pos }),
      battery: battery ? Math.round(battery.level * 100) : undefined,
    },
    true,
  );
}
function monitor() {
  if (watch != null) {
    stop();
    render();
    D.close();
    return;
  }
  if (mine().mode === "Paused") throw Error("Change privacy mode first");
  if (!navigator.geolocation) throw Error("GPS unavailable");
  D.close();
  geoStatus = "Waiting for GPS";
  render();
  navigator
    .getBattery?.()
    .then((v) => (battery = v))
    .catch(() => {});
  watch = navigator.geolocation.watchPosition(
    async (p) => {
      if (watch == null) return;
      let now = Date.now();
      fix = {
        lat: p.coords.latitude,
        lng: p.coords.longitude,
        accuracy: p.coords.accuracy,
        speed: p.coords.speed,
        heading: p.coords.heading,
        at: Math.round(p.timestamp),
      };
      geoStatus = "GPS ±" + Math.ceil(fix.accuracy) + " m · " + time(fix.at);
      if (!lastPulse) map.setView([fix.lat, fix.lng], 15);
      let zs = zones();
      for (let z of zs) {
        let status = assess(z, fix, now);
        z.status =
          status === "checking" || status === "uncertain" ? status : "";

        if (
          (status === "inside" || status === "outside") &&
          scheduled(z, new Date())
        )
          queueZone(
            status === "outside",
            z.care,
            observe(z, status === "outside", new Date()),
          );
      }
      save(zs);
      render();
      checkTravel();
      if (
        now - lastPulse >
        (battery?.level < 0.2 && !mine().session ? 20000 : 5000)
      ) {
        lastPulse = now;
        try {
          await pulse();
        } catch {
          toast("Location update failed");
        }
      }
    },
    (e) => {
      geoStatus = e.message;
      if (e.code === 1) {
        stop();
        geoStatus = "Location denied";
      }
      render();
    },
    {
      enableHighAccuracy: localStorage.powerSC !== "1",
      maximumAge: 5000,
      timeout: 20000,
    },
  );
}
let queue = [],
  sending = false;
function queueZone(exit, care, unusual) {
  queue.push({
    op: "zone",
    unusual,
    exit,
    care,
    at: Date.now(),
    eventId: crypto.randomUUID(),
  });
  localStorage.setItem(key() + "queue", JSON.stringify(queue));
  flush();
}
async function flush() {
  if (sending || !queue.length || demo) return;
  sending = true;
  try {
    while (queue.length) {
      if (mine().mode !== "Paused" && Date.now() - queue[0].at < 3590000)
        await sync(queue[0]);
      queue.shift();
      localStorage.setItem(key() + "queue", JSON.stringify(queue));
    }
  } catch {
    toast("Zone alert pending. Keep page open.");
  } finally {
    sending = false;
  }
}
async function run(a) {
  let [op, k, j] = a.split(":"),
    m = mine();
  if (["Overview", "Safe zones", "Activity"].includes(op)) {
    D.close();
    tab = op;
    selected = false;
    render();
    return;
  }
  switch (op) {
    case "close":
      D.close();
      return;
    case "plus":
      map.zoomIn();
      return;
    case "minus":
      map.zoomOut();
      return;
    case "fit":
      fit();
      return;
    case "alerts":
      modal("Notifications", history());
      return;
    case "person":
      profile(k);
      return;
    case "focus":
      await run("Overview");
      map.setView([c.members[k].pos.lat, c.members[k].pos.lng], 15);
      return;
    case "settings":
      settings();
      return;
    case "contact":
      modal(
        "Emergency contact",
        form(
          "contact",
          field(
            "phone",
            "Phone number stored on this device",
            'type="tel" placeholder="+923001234567"',
          ) +
            "<p>Calls and texts require your confirmation in the phone app.</p>",
          "Save contact",
        ),
      );
      return;
    case "account":
      accountForm();
      return;
    case "retry":
      await boot();
      return;
    case "demo":
      modal(
        "Practice circle",
        "<p>Try a simulated event. No one will receive a real alert. The map and members are fictional.</p>" +
          btn("simulate:noise", "Uncertain GPS", LocateFixed, "job") +
          btn("simulate:exit", "Confirmed exit", MapPin, "job") +
          btn("simulate:offline", "Missed offline check-in", Clock3, "job") +
          btn("simulate:care", "Caregiver alert", HeartHandshake, "job") +
          btn("reset", "Reset practice") +
          btn("account", "Start my circle", UserPlus, "primary"),
      );
      return;
    case "reset":
      localStorage.removeItem(key());
      c = sample();
      D.close();
      render();
      fit();
      return;
    case "simulate": {
      let now = Date.now(),
        z = { r: 300, lat: 37.78, lng: -122.427, state: "inside" };
      if (k === "offline") {
        c.members.b.seen = now - 480000;
        c.members.b.session = { kind: "Journey", due: now - 10 };
        tick(c, now);
      } else if (k === "care")
        apply(
          c,
          "d",
          {
            op: "zone",
            at: now,
            eventId: crypto.randomUUID(),
            care: true,
            exit: true,
          },
          now,
        );
      else {
        for (let i = 0; i < 2; i++) {
          let p = {
            lat: 37.78,
            lng: k === "noise" ? -122.4236 : -122.417,
            at: now - 1 + i,
            accuracy: k === "noise" ? 100 : 8,
          };
          if (assess(z, p, now) === "outside") {
            m.pos = p;
            m.place = "Outside zone";
            apply(
              c,
              id,
              { op: "zone", at: now, eventId: crypto.randomUUID(), exit: true },
              now,
            );
          }
        }
        toast(
          k === "noise"
            ? "Uncertain GPS · awaiting a reliable fix"
            : "Confirmed exit · circle event added",
        );
      }
      D.close();
      tab = k === "exit" ? "Activity" : "Overview";
      render();
      return;
    }
    case "brief": {
      let output = $("#brief");
      output.textContent = "Generating…";
      brief(c.cases.find((x) => x.id === k))
        .then(
          (t) => (output.textContent = "AI draft • Check the timeline. " + t),
        )
        .catch((e) => (output.textContent = e.message));
      return;
    }
    case "propose": {
      let input = $("[name=before]");
      propose($("[name=words]").value)
        .then((t) => {
          input.value = t;
          toast("AI suggested " + t + " · check before saving");
        })
        .catch((e) => toast(e.message));
      return;
    }
    case "quickHelp": {
      localStorage.setItem(
        key() + "quick",
        localStorage.getItem(key() + "quick") === "yes" ? "no" : "yes",
      );
      advanced();
      return;
    }
    case "advanced":
      advanced();
      return;
    case "assist":
      guide();
      return;
    case "register":
      await sync({ op: "publicKey", key: localPair().key });
      advanced();
      return;
    case "unsub":
      await sync({ op: "unsubscribe" });
      D.close();
      toast("Push removed for this circle");
      return;
    case "link": {
      let v = await sync({ op: "connect" });
      modal(
        "Pair this phone",
        '<p>Paste this private token into the SafeCircle Android companion. Do not share it. Generating a new one revokes the previous device.</p><input id="linktoken" readonly value="' +
          esc(v.link) +
          '">' +
          btn("copylink", "Copy pairing token", Copy, "primary"),
      );
      return;
    }
    case "copylink":
      await navigator.clipboard.writeText($("#linktoken").value);
      toast("Copied");
      return;
    case "unlink":
      await sync({ op: "disconnect" });
      D.close();
      toast("Android disconnected");
      return;
    case "large":
      localStorage.largeSC = document.body.classList.toggle("large")
        ? "1"
        : "0";
      D.close();
      return;
    case "voice": {
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Speech) throw Error("Speech recognition unavailable");
      const r = new Speech();
      r.lang = "en-US";
      r.onresult = (e) => {
        let t = e.results[0][0].transcript.toLowerCase();
        if (/help|madad|sos/.test(t)) run("sos");
        else if (/check/.test(t)) run("check");
        else if (/timer/.test(t)) run("start");
        else toast("Try help, timer or check in");
      };
      r.onerror = () => toast("Speech not recognized");
      r.start();
      toast("Listening…");
      return;
    }
    case "clearPin":
      localStorage.removeItem(key() + "pin");
      advanced();
      return;
    case "circles": {
      const v = await api({ op: "list" });
      modal(
        "My circles",
        "<p>Only the selected circle uses this tab’s GPS. Timers continue in other circles.</p>" +
          v.circles
            .map((r) =>
              btn(
                "switch:" + r.id,
                esc(r.title) + (r.id === circle ? " · current" : ""),
                Users,
                "job",
              ),
            )
            .join("") +
          btn("account", "Create or join another", UserPlus, "primary"),
      );
      return;
    }
    case "switch":
      sessionStorage.activeSC = k;
      location.reload();
      return;
    case "guest":
      modal(
        "Temporary access",
        form(
          "guest",
          select("hours", "Hours after joining", ["1", "8", "24", "168"]) +
            "<p>Guests can see circle activity and respond until expiry. Sharing coordinates requires each member’s consent.</p>",
          "Generate invitation",
        ),
      );
      return;
    case "power":
      localStorage.powerSC = localStorage.powerSC === "1" ? "0" : "1";
      toast("Applies next time GPS starts");
      return;
    case "manage":
      modal(
        c.title,
        (!demo ? btn("circles", "Switch or add circle", Users) : "") +
          (demo
            ? btn(
                "account",
                "Create or join a real circle",
                UserPlus,
                "primary",
              )
            : id === c.owner
              ? btn("invite", "Generate invite", UserPlus, "primary") +
                btn("guest", "Guest invite")
              : "<p>Ask the owner for an invitation.</p>") +
          Object.entries(c.members)
            .map(
              ([u, v]) =>
                `<div class="event">${avatar(v)}${esc(v.name)} ${u === c.owner ? "(owner)" : ""}${!demo && (u === id || id === c.owner) ? btn("remove:" + u, u === id ? "Leave" : "Remove", null, "danger") : ""}</div>`,
            )
            .join(""),
      );
      return;
    case "invite": {
      let v = await sync({ op });
      modal(
        "One-use invitation",
        '<p>Share the site URL and this code privately. Expires in 30 minutes. A new code replaces the previous one.</p><input readonly id="code" value="' +
          v.code +
          '">' +
          btn("copy", "Copy invitation", Copy, "primary"),
      );
      return;
    }
    case "copy":
      await navigator.clipboard.writeText(
        location.origin +
          " · Sign in, choose Join circle and enter " +
          $("#code").value,
      );
      toast("Copied");
      return;
    case "remove":
      if (
        !confirm(
          "Remove membership? Leaving as owner transfers ownership to the next member.",
        )
      )
        return;
      if (k === id) {
        stop();
        localStorage.removeItem(key() + "queue");
        localStorage.removeItem(key());
      }
      await sync({ op, target: k });
      break;
    case "check":
      modal(
        "Check in",
        "<p>Tell your circle you’re OK" +
          (m.session ? " and end your timer" : "") +
          ". Open incidents stay active.</p>" +
          (localStorage.getItem(key() + "pin")
            ? form(
                "pincheck",
                "<label>Check-in code (optional)<input type=password name=pin autocomplete=off></label>",
                "I’m OK",
              )
            : btn("ok", "I’m OK", CheckCheck, "primary")) +
          btn("sos", "I need help", Radio, "danger"),
      );
      return;
    case "start":
      modal(
        "Safety timer",
        form(
          "start",
          select(
            "kind",
            "Activity",
            [
              "Journey",
              "Walk",
              "Taxi",
              "Meeting",
              "Exercise",
              "Home",
              "Caregiver walk",
            ],
            k === "care" ? "Caregiver walk" : "Journey",
          ) +
            duration +
            tripFields() +
            "<p>Your circle sees the deadline. A missed check-in appears when someone connects, even inside a zone. Keep a recipient online. This timer does not turn on GPS.</p>",
          "Start timer",
        ),
      );
      return;
    case "care":
      modal(
        "Caregiver mode",
        "<p>Agree on a walking zone and return time with the person first. Set the zone on their device. If they’re missing, begin searching and contact local emergency services immediately.</p>" +
          btn("start:care", "Start my walk", Route, "primary") +
          btn("add", "Add walking zone", MapPinPlus) +
          contact() +
          "<h3>Report a person missing</h3>" +
          Object.entries(c.members)
            .filter(([u]) => u !== id)
            .map(([u, v]) =>
              btn("missing:" + u, esc(v.name), ShieldAlert, "job"),
            )
            .join(""),
      );
      return;
    case "missing":
      if (
        !confirm("Alert your circle that " + c.members[k].name + " is missing?")
      )
        return;
      await sync({ op, target: k });
      break;
    case "sos":
      modal(
        "Send SOS?",
        "<p>" +
          (demo
            ? "Practice only. No real alert will be sent."
            : Object.keys(c.members).length === 1
              ? "You are the only member. No one else will receive this."
              : "Delivery depends on connectivity and push permissions.") +
          " This does not call emergency services.</p>" +
          btn("send", "Send SOS now", Radio, "red") +
          contact(),
      );
      return;
    case "send":
      await sync({ op: "sos" });
      D.close();
      if (!demo && fix && m.mode === "Emergency only")
        pulse().catch(() => toast("Location unavailable"));
      toast(
        demo
          ? "Practice SOS created"
          : "Server accepted SOS · awaiting response",
      );
      break;
    case "ok":
    case "cancel":
    case "extend":
      await sync({ op });
      D.close();
      toast(op === "ok" ? "Checked in" : "Timer updated");
      break;
    case "case":
      response(c.cases.find((x) => x.id === k));
      return;
    case "ack":
    case "task":
      await sync({ op, case: k, job: jobs[j] });
      response(c.cases.find((x) => x.id === k));
      return;
    case "parse": {
      let t = parseRule($("[name=words]").value);
      if (!t)
        throw Error(
          "Use “before 2 pm” or “se 2 pm se pehle”. Include AM or PM.",
        );
      $("[name=before]").value = t;
      toast("Proposed " + t + " · review before saving");
      return;
    }
    case "add":
      await run("Overview");
      selected = true;
      render();
      toast("Tap the center of your zone on the map");
      return;
    case "delete":
      save(zones().filter((z, i) => i !== +k));
      render();
      return;
    case "gps":
      monitor();
      return;
    case "notify":
      await notifications();
      return;
    case "signout":
      stop();
      window.top.location.href = "/signout-with-chatgpt?return_to=/";
      return;
  }
  D.close();
}
async function submit(f) {
  let b = Object.fromEntries(new FormData(f));
  b.op = f.dataset.op;
  if (b.minutes) b.minutes = +b.minutes;
  if (b.op === "pin") {
    localStorage.setItem(key() + "pin", await pinDigest(b.pin));
    D.close();
    toast("Code set");
    return;
  }
  if (b.op === "pincheck") {
    if (b.pin) {
      if ((await pinDigest(b.pin)) !== localStorage.getItem(key() + "pin"))
        throw Error("Code not recognized");
      await run("send");
    } else await run("ok");
    return;
  }
  if (b.op === "guest") {
    let v = await sync({ op: "invite", hours: +b.hours });
    modal(
      "One-use guest code",
      "<p>Redeem within 30 minutes. Access lasts " +
        +b.hours +
        ' hours.</p><input readonly id="code" value="' +
        v.code +
        '">' +
        btn("copy", "Copy invitation", Copy),
    );
    return;
  }
  if (b.op === "mode") {
    b.audience = new FormData(f).getAll("audience");
    if (b.encrypted) {
      const peers = {};
      if (
        mine().key !== localPair().key ||
        !["Journey", "Emergency only"].includes(b.mode)
      )
        throw Error("Register this browser and select a precise mode");
      for (let k of b.audience) {
        if (!c.members[k]?.key)
          throw Error("Each recipient must register a key");
        peers[k] = c.members[k].key;
      }
      if (
        !confirm(
          "Have you verified these recipient keys directly?\n" +
            b.audience
              .map((k) => c.members[k].name + " " + peers[k])
              .join("\n"),
        )
      )
        return;
      localStorage.setItem(key() + "trusted", JSON.stringify(peers));
    }
  }
  let plan;
  if (b.op === "start") {
    const zs = zones();
    if (b.dest !== "" || +b.idle || +b.corridor) {
      if (!fix || Date.now() - fix.at > 60000)
        throw Error("Enable GPS first and wait for a fresh reading");
      if (+b.corridor && b.dest === "")
        throw Error("Select a destination first");
      plan = {
        from: fix,
        dest: zs[b.dest],
        via: b.via === "" ? [] : [zs[b.via]],
        idle: +b.idle,
        corridor: +b.corridor,
      };
    }
    b = { op: "start", kind: b.kind, minutes: b.minutes };
  }
  if (["create", "join"].includes(b.op)) {
    const v = await api(b);
    sessionStorage.activeSC = v.circle;
    location.reload();
    return;
  }
  if (b.op === "contact") {
    if (!/^\+?\d{6,15}$/.test(b.phone))
      throw Error("Use digits with optional leading +");
    localStorage.setItem(key() + "phone", b.phone);
  } else if (b.op === "zoneForm") {
    if (b.words && !b.before)
      throw Error("Review the time first or clear the optional rule");
    delete b.words;
    b.days = new FormData(f).getAll("days");
    save([
      ...zones(),
      { ...b, lat: +b.lat, lng: +b.lng, r: +b.r, care: !!b.care },
    ]);
    tab = "Safe zones";
    render();
  } else {
    if (b.op === "resolve") b.op = "close";
    await sync(b);
    if (b.op === "start")
      trip = plan ? { ...plan, started: mine().session.started } : null;
    if (!demo && b.op === "mode" && fix && b.mode !== "Paused")
      pulse().catch(() => toast("Waiting for GPS update"));
    if (b.mode === "Paused") {
      stop();
      queue = [];
      localStorage.removeItem(key() + "queue");
      render();
    }
    D.close();
    toast(demo ? "Practice updated" : "Saved to circle");
  }
  D.close();
}
async function guard(fn, sos) {
  if (busy && !sos) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    toast(sos ? "SOS not confirmed. Call for help directly." : e.message);
  } finally {
    busy = false;
  }
}
let taps = [];
document.addEventListener("click", (e) => {
  if (
    e.target.closest(".brand") &&
    localStorage.getItem(key() + "quick") === "yes"
  ) {
    let now = Date.now();
    taps = [...taps.filter((t) => now - t < 1600), now];
    if (taps.length >= 3) {
      taps = [];
      guard(() => run("send"), true);
      return;
    }
  }
  let a = e.target.closest("[data-a]")?.dataset.a;
  if (a) guard(() => run(a), a === "send");
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  guard(() => submit(e.target));
});
init();
render();
boot();
setInterval(async () => {
  if (!busy) {
    try {
      await sync({ op: "read" }, true);
      flush();
    } catch {}
  }
}, 6000);
