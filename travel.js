import { distance } from "./engine.js";
export function scheduled(z, date) {
  const hm = date.toTimeString().slice(0, 5);
  if (z.days?.length && !z.days.includes(String(date.getDay()))) return false;
  if (z.after && z.before && z.after > z.before)
    return hm >= z.after || hm < z.before;
  return (!z.after || hm >= z.after) && (!z.before || hm < z.before);
}
export function observe(z, exit, date) {
  const h = date.getHours() + date.getMinutes() / 60;
  z.routines ??= {};
  let samples = z.routines[String(exit)] || [];
  const diff = (t) => Math.min(Math.abs(t - h), 24 - Math.abs(t - h));
  const unusual = samples.length >= 5 && samples.every((t) => diff(t) > 2);
  z.routines[String(exit)] = [...samples.slice(-19), h];
  return unusual;
}
export function offRoute(a, b, p) {
  const n = 111195,
    l = Math.cos((a.lat * Math.PI) / 180) * n;
  const x = (b.lng - a.lng) * l,
    y = (b.lat - a.lat) * n,
    dx = (p.lng - a.lng) * l,
    dy = (p.lat - a.lat) * n;
  const u = Math.max(0, Math.min(1, (dx * x + dy * y) / (x * x + y * y || 1)));
  return Math.hypot(dx - x * u, dy - y * u);
}
export function travel(plan, p, now) {
  if (
    !plan ||
    !p ||
    p.at <= plan.last ||
    now - p.at > 60000 ||
    p.accuracy > 100
  )
    return;
  plan.last = p.at;
  if (plan.dest) {
    const d = distance(p, plan.dest);
    plan.arrivals = d + p.accuracy < plan.dest.r ? (plan.arrivals || 0) + 1 : 0;
    if (plan.arrivals >= 2) return "Arrival detected";
    if (plan.corridor) {
      const route = [plan.from, ...plan.via, plan.dest];
      const deviation = Math.min(
        ...route.slice(1).map((to, i) => offRoute(route[i], to, p)),
      );
      plan.misses =
        deviation > plan.corridor + p.accuracy ? (plan.misses || 0) + 1 : 0;
      if (plan.misses >= 2 && !plan.warned) return "Outside planned route";
    }
  }
  if (
    !plan.anchor ||
    distance(p, plan.anchor) > 50 + p.accuracy + plan.anchor.accuracy ||
    p.at - plan.recent > 120000
  )
    plan.anchor = p;
  plan.recent = p.at;
  if (plan.idle && !plan.still && p.at - plan.anchor.at >= plan.idle * 60000)
    return "No movement detected";
}
export function nearest(c, incident, now) {
  const fresh = (p) => p && now - p.at < 120000 && p.accuracy <= 100;
  const at = c.members[incident.person]?.pos;
  if (!fresh(at)) return null;
  return (
    Object.entries(c.members)
      .filter(([k, m]) => k !== incident.person && fresh(m.pos))
      .map(([, m]) => ({ name: m.name, d: distance(at, m.pos) }))
      .sort((a, b) => a.d - b.d)[0] ?? null
  );
}
