import { action } from "./api.js";
export default {
  async fetch(req, env) {
    let u = new URL(req.url),
      files = FILES;
    if (u.pathname === "/api") {
      let uid = req.headers.get("oai-authenticated-user-id");
      let json = (obj, status = 200) =>
        Response.json(obj, {
          status,
          headers: { "cache-control": "no-store" },
        });
      if (!uid) return json({ anonymous: true }, 401);
      if (
        req.method !== "POST" ||
        req.headers.get("x-circle") !== "1" ||
        req.headers.get("sec-fetch-site") === "cross-site"
      )
        return json({ error: "Invalid request" }, 403);
      try {
        let raw = await req.text();
        if (raw.length > 4096) return json({ error: "Too large" }, 413);
        return json(await action(env.DB, uid, JSON.parse(raw)));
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
