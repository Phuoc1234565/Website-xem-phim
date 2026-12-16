// Local HTTP contract fixture for Auth and PostgREST. Only minted test sessions are accepted.
import http from "node:http";
import { randomUUID, randomBytes, createHmac, createHash } from "node:crypto";
const users = new Map(),
  tokens = new Map(),
  confirmations = new Map(),
  rows = new Map();
const secret = randomBytes(32);
const editorial = process.env.EDITORIAL_FIXTURE==="1"
  ? await (await import("../editorial/database.mjs")).editorialFixture(users) : null;
function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: "authenticated",
    aud: "authenticated",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    created_at: new Date(0).toISOString(),
    identities: [],
  };
}
function session(user) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const payload =
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({
      sub: user.id,
      role: "authenticated",
      aud: "authenticated",
      iat: now,
      exp: now + 3600,
    });
  const access_token =
    payload +
    "." +
    createHmac("sha256", secret).update(payload).digest("base64url");
  tokens.set(access_token, user);
  return {
    access_token,
    refresh_token: randomUUID(),
    expires_in: 3600,
    expires_at: now + 3600,
    token_type: "bearer",
    user: publicUser(user),
  };
}
http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1:3258"),
      path = url.pathname;
    res.setHeader("access-control-allow-origin", "http://127.0.0.1:3257");
    res.setHeader(
      "access-control-allow-headers",
      req.headers["access-control-request-headers"] ?? "*",
    );
    res.setHeader("access-control-allow-methods", "GET,POST,PUT,OPTIONS");
    const send = (value, status = 200) => {
      res.writeHead(status, {
        "content-type": "application/json",
        "cache-control": "no-store",
      });
      res.end(JSON.stringify(value));
    };
    if (req.method === "OPTIONS") return send({});
    let raw = "";
    for await (const part of req) raw += part;
    const data = raw ? JSON.parse(raw) : {},
      user = tokens.get((req.headers.authorization ?? "").slice(7));
    if (path === "/health") return send({ ok: true });
    if (path === "/auth/v1/signup") {
      if (users.has(data.email))
        return send({ msg: "User already registered" }, 422);
      const u = {
        id: randomUUID(),
        email: data.email,
        password: data.password,
        confirmed: false,
        challenge: data.code_challenge,
      };
      users.set(u.email, u);
      await editorial?.addUser(u.id);
      confirmations.set("test-signup-" + u.email, u);
      return send(publicUser(u));
    }
    if (path === "/auth/v1/recover") {
      const u = users.get(data.email);
      if (u) confirmations.set("test-recovery-" + u.email, u);
      return send({});
    }
    if (path === "/auth/v1/verify") {
      const u = confirmations.get(data.token_hash);
      if (!u) return send({ msg: "Expired link" }, 403);
      confirmations.delete(data.token_hash);
      u.confirmed = true;
      return send(session(u));
    }
    if (path === "/auth/v1/token") {
      if (url.searchParams.get("grant_type") === "pkce") {
        const u = confirmations.get(data.auth_code);
        if (
          !u ||
          createHash("sha256")
            .update(data.code_verifier ?? "")
            .digest("base64url") !== u.challenge
        )
          return send({ msg: "Invalid code verifier" }, 400);
        confirmations.delete(data.auth_code);
        u.confirmed = true;
        return send(session(u));
      }
      const u = users.get(data.email);
      return u?.confirmed && u.password === data.password
        ? send(session(u))
        : send({ msg: "Invalid login credentials" }, 400);
    }
    if (path === "/auth/v1/user" && user) {
      if (req.method === "PUT") user.password = data.password;
      return send(publicUser(user));
    }
    if (path === "/auth/v1/logout" && user) {
      tokens.delete(req.headers.authorization.slice(7));
      return send({});
    }
    if (editorial && req.method === "POST") {
      if (path === "/rest/v1/rpc/editorial_action") return editorial.rpc(user, data.cmd, send);
      if (path === "/rest/v1/rpc/community_action") return editorial.rpc(user, data.cmd, send, true);
    }
    if (!user) return send({ msg: "Missing test session" }, 401);
    if (["/rest/v1/saved_titles", "/rest/v1/watch_progress"].includes(path)) {
      const matches = row => [...url.searchParams].every(
        ([col, v]) => col === "select" || String(row[col]) === v.slice(3),
      );
      const single = req.headers.accept?.includes("vnd.pgrst.object");
      if (editorial && path === "/rest/v1/watch_progress") {
        try {
          const result = await editorial.progress(user, req.method === "POST" ? data : null);
          if (!result) return send(null, 201);
          const found = result.filter(matches);
          return send(single ? found[0] : found);
        } catch {
          return send({ message: "Invalid progress" }, 400);
        }
      }
      const key = [
        path,
        user.id,
        data.title_slug,
        data.season_number,
        data.episode_number,
      ].join("/");
      if (req.method === "POST") {
        if (data.user_id !== user.id)
          return send({ message: "owner mismatch" }, 403);
        const old = rows.get(key);
        if (
          !old ||
          data.updated_at + data.change_id > old.updated_at + old.change_id
        )
          rows.set(key, data);
        return send(null, 201);
      }
      const found = [...rows]
        .filter(
          ([k, row]) =>
            k.startsWith(path + "/" + user.id + "/") &&
            matches(row),
        )
        .map(([, row]) => row);
      return send(single ? found[0] : found);
    }
    return send({ msg: "unknown fixture endpoint" }, 404);
  })
  .listen(3258, "127.0.0.1");
