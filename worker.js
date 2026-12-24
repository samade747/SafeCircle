import { deliver } from "./alerts.js";
import { sweep } from "./scheduler.js";
import { action, hash, list } from "./api.js";
export default {
  async fetch(req, env, ctx) {
    let u = new URL(req.url),
      files = FILES;
    if (u.pathname === "/tick" && req.method === "POST") {
      await sweep(env, ctx);
      return new Response(null, { status: 204 });
    }
    const device = u.pathname === "/device";
    if (u.pathname === "/api" || device) {
      let uid = req.headers.get("oai-authenticated-user-id");
      let json = (obj, status = 200) =>
        Response.json(obj, {
          status,
          headers: { "cache-control": "no-store" },
        });
      if (!uid && !device) return json({ anonymous: true }, 401);
      if (
        req.method !== "POST" ||
        req.headers.get("x-circle") !== "1" ||
        req.headers.get("sec-fetch-site") === "cross-site"
      )
        return json({ error: "Invalid request" }, 403);
      try {
        let raw = await req.text();
        if (raw.length > 16000) return json({ error: "Too large" }, 413);
        let b = JSON.parse(raw),
          native = null;
        if (device) {
          let [circle, member, secret] = (
            req.headers.get("x-device") || ""
          ).split(".");
          if (
            !/^[a-f0-9-]{36}$/.test(circle) ||
            !/^[a-f0-9]{64}$/.test(member) ||
            !secret
          )
            return json({ error: "Pair first" }, 403);
          b.circle = circle;
          native = { member, digest: await hash(secret) };
        }
        if (!native && b.op === "list")
          return json({ circles: await list(env.DB, uid) });
        let v = await action(
          env.DB,
          uid,
          b,
          Date.now(),
          (rs) => deliver(env, ctx, rs),
          native,
        );
        if (!device) {
          v.pushKey = env.PUSH_PUBLIC;
          v.carrier = !!(
            env.TWILIO_SID &&
            env.TWILIO_FROM &&
            env.TWILIO_TOKEN &&
            JSON.parse(env.VERIFIED_CONTACTS || "{}")[v.id]
          );
        }
        return json(v);
      } catch (e) {
        return json(
          {
            error: /D1|SQL|TypeError|SyntaxError/.test(String(e))
              ? "Unable to sync. Retry."
              : e.message,
          },
          400,
        );
      }
    }
    if (!Object.hasOwn(files, u.pathname))
      return new Response("Missing", { status: 404 });
    let [type, data] = files[u.pathname];
    return new Response(
      type === "image/jpeg"
        ? Uint8Array.from(atob(data), (x) => x.charCodeAt(0))
        : data,
      {
        headers: {
          "content-type": type,
          "referrer-policy": "strict-origin",
          "X-Content-Type-Options": "nosniff",
          "content-security-policy":
            "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
        },
      },
    );
  },
};
