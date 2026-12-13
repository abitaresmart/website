import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./contact.mjs";

const origin = "https://abitaresmart.com";
const valid = {
  language: "it", email: "guest+test@example.com", location: "Milano",
  message: "Luci & clima\nÈ possibile?", topic: "lighting", "cf-turnstile-response": "token",
};
const verified = { success: true, hostname: "abitaresmart.com", action: "contact" };
const allow = { limit: async () => ({ success: true }) };
const limits = { CONTACT_ATTEMPTS: allow, CONTACT_SENDS: allow, CONTACT_INBOX: allow };

function submit(t, fields = {}, verification = verified, source = origin) {
  const request = new Request(origin + "/api/contact", {
    method: "POST", headers: { origin: source }, body: new URLSearchParams({ ...valid, ...fields }),
  });
  const send = t.mock.fn();
  const verify = t.mock.method(globalThis, "fetch", async () => Response.json(verification));
  const result = worker.fetch(request, {
    ...limits, TURNSTILE_SECRET: "secret", CONTACT_TO: "info@abitaresmart.com", EMAIL: { send },
  });
  return { send, verify, result };
}

test("forwards to the configured mailbox and preserves the visitor as Reply-To", async t => {
  const { send, verify, result } = submit(t);
  assert.equal((await result).status, 200);
  assert.equal(verify.mock.calls[0].arguments[1].body.get("response"), "token");
  assert.equal(send.mock.callCount(), 1);
  const [email] = send.mock.calls[0].arguments;
  assert.equal(email.from.email, "info@abitaresmart.com");
  assert.equal(email.to, "info@abitaresmart.com");
  assert.equal(email.replyTo, valid.email);
  assert.ok(email.text.includes(valid.topic) && email.text.includes(valid.message));
});

for (const [label, fields, status] of [
  ["missing token", { "cf-turnstile-response": "" }, 403],
  ["bad email", { email: "a@b.it\r\nBcc: other@example.com" }, 400],
  ["multiple recipients", { email: "a@b.it,c@d.it" }, 400],
  ["recipient override", { to: "other@example.com" }, 400],
  ["invalid local part", { email: "a..b@b.it" }, 400],
  ["invalid domain", { email: "a@-invalid.it" }, 400],
  ["header newline before trimming", { email: "a@b.it\r\n" }, 400],
  ["location line break", { location: "Roma\nMilano" }, 400],
  ["directional override", { message: "test\u202eabc" }, 400],
  ["invalid topic", { topic: "a/link" }, 400],
  ["ambiguous subject", { service: "Renovation" }, 400],
  ["oversized token", { "cf-turnstile-response": "a".repeat(2049) }, 403],
  ["blank message", { message: " " }, 400],
  ["oversized body", { message: "x".repeat(33000) }, 413],
  ["unknown language", { language: "fr" }, 400],
]) {
  test(label, async t => {
    const { send, verify, result } = submit(t, fields);
    assert.equal((await result).status, status);
    assert.equal(verify.mock.callCount(), 0);
    assert.equal(send.mock.callCount(), 0);
  });
}

for (const check of [{ success: false }, { hostname: "example.com" }, { action: "login" }]) {
  test("rejects challenge " + JSON.stringify(check), async t => {
    const { send, result } = submit(t, {}, { ...verified, ...check });
    assert.equal((await result).status, 403);
    assert.equal(send.mock.callCount(), 0);
  });
}

test("rejects a foreign origin", async t => {
  const { send, result } = submit(t, {}, verified, "https://example.com");
  assert.equal((await result).status, 403);
  assert.equal(send.mock.callCount(), 0);
});

test("does not claim success or disclose provider errors", async t => {
  const { send, result } = submit(t, { language: "en", topic: "", service: "Renovation" });
  send.mock.mockImplementation(() => { throw new Error("private provider details"); });
  const response = await result;
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, error: "unavailable" });
  assert.match(send.mock.calls[0].arguments[0].text, /Renovation/);
});

const endpoint = "https://abitaresmart-contact.abitaresmart.workers.dev/api/contact";
const split = {
  ...limits,
  CROSS_ACCOUNT: true, EMAIL_ACCOUNT_ID: "a".repeat(32), EMAIL_API_TOKEN: "mock",
  TURNSTILE_SECRET: "secret", CONTACT_TO: "team@example.com",
};

function submitSplit(overrides = {}, source = origin, { url = endpoint, headers, body = new URLSearchParams(valid) } = {}) {
  return worker.fetch(new Request(url, {
    method: "POST", headers: { origin: source, ...headers }, body,
  }), { ...split, ...overrides });
}

test("cross-account requests verify the website and send through the domain account", async t => {
  const mock = t.mock.method(globalThis, "fetch", async url => url.includes("siteverify")
    ? Response.json(verified)
    : Response.json({ success: true, result: { queued: [split.CONTACT_TO] } }));
  const response = await submitSplit();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(mock.mock.callCount(), 2);
  assert.equal(mock.mock.calls[0].arguments[1].redirect, "manual");
  const [url, options] = mock.mock.calls[1].arguments;
  assert.equal(url, "https://api.cloudflare.com/client/v4/accounts/" + split.EMAIL_ACCOUNT_ID + "/email/sending/send");
  assert.equal(options.redirect, "manual");
  assert.equal(options.headers.Authorization, "Bearer mock");
  const mail = JSON.parse(options.body);
  assert.equal(mail.from.address, "info@abitaresmart.com");
  assert.equal(mail.to, split.CONTACT_TO);
  assert.equal(mail.reply_to, valid.email);
});

test("the email request stops at a redirect and reports a delivery failure", async t => {
  const mock = t.mock.method(globalThis, "fetch", async url => url.includes("siteverify")
    ? Response.json(verified)
    : Response.redirect("https://example.com/redirect", 307));
  assert.equal((await submitSplit()).status, 503);
  assert.equal(mock.mock.callCount(), 2);
});

test("split mode rejects missing secrets and foreign origins before verifying or sending", async t => {
  const mock = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected request"); });
  assert.equal((await submitSplit({ EMAIL_API_TOKEN: "" })).status, 503);
  assert.equal((await submitSplit({ EMAIL_ACCOUNT_ID: "" })).status, 503);
  assert.equal((await submitSplit({}, "https://example.com")).status, 403);
  assert.equal(mock.mock.callCount(), 0);
});

test("a permanent bounce does not count as a successful submission", async t => {
  t.mock.method(globalThis, "fetch", async url => url.includes("siteverify")
    ? Response.json(verified)
    : Response.json({ success: true, result: { permanent_bounces: [split.CONTACT_TO] } }));
  assert.equal((await submitSplit()).status, 503);
});

test("rejects unexpected URLs, media types and malformed fields before verification", async t => {
  const mock = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected request"); });
  const body = new URLSearchParams(valid).toString();
  const headers = { "content-type": "application/x-www-form-urlencoded" };
  for (const [options, expected] of [
    [{ url: endpoint.replace(".abitaresmart.", ".another.") }, 404],
    [{ url: endpoint + "?extra=true" }, 404],
    [{ headers: { "content-type": "application/json" } }, 415],
    [{ headers: { "content-encoding": "gzip" } }, 415],
    [{ headers: { "content-length": "32769" } }, 413],
    [{ headers, body: body + "&%65mail=other%40example.org" }, 400],
    [{ headers, body: body + "%ZZ" }, 400],
    [{ headers, body: body + "%FF" }, 400],
  ]) assert.equal((await submitSplit({}, origin, options)).status, expected);
  assert.equal((await worker.fetch(new Request(endpoint), split)).status, 405);
  assert.equal(mock.mock.callCount(), 0);
});

for (const stage of Object.keys(limits)) {
  test("stops at " + stage + " and returns a retry delay", async t => {
    const mock = t.mock.method(globalThis, "fetch", async () => Response.json(verified));
    const calls = [];
    const bindings = Object.fromEntries(Object.keys(limits).map(name => [name, {
      async limit() { calls.push(name); return { success: name !== stage }; },
    }]));
    const response = await submitSplit(bindings);
    assert.equal(response.status, 429);
    assert.equal(response.headers.get("Retry-After"), "60");
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await response.json(), { ok: false, error: "rate_limited" });
    assert.deepEqual(calls, Object.keys(limits).slice(0, Object.keys(limits).indexOf(stage) + 1));
    assert.equal(mock.mock.callCount(), stage === "CONTACT_ATTEMPTS" ? 0 : 1);
  });
}

test("missing or unavailable limits fail closed", async t => {
  const mock = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected request"); });
  for (const binding of [undefined, { limit: () => ({}) }, { limit() { throw new Error("offline"); } }]) {
    assert.equal((await submitSplit({ CONTACT_ATTEMPTS: binding })).status, 503);
  }
  assert.equal(mock.mock.callCount(), 0);
});

test("groups IPv6 by /64 and ignores client-forwarded IPs", async t => {
  const limit = t.mock.fn(async () => ({ success: true }));
  const send = t.mock.fn();
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ success: false }));
  for (const [ip, key] of [
    ["2001:db8::1", "2001:db8:0:0::/64"],
    ["2001:0DB8:0000:0000:1:2:3:4", "2001:db8:0:0::/64"],
    ["2001:db8::1:2:3:4:5", "2001:db8:0:1::/64"],
    ["192.0.2.1", "192.0.2.1"],
    [null, "unknown"],
  ]) {
    const headers = { "X-Forwarded-For": "192.0.2.99" };
    if (ip) headers["CF-Connecting-IP"] = ip;
    const response = await submitSplit({ CONTACT_ATTEMPTS: { limit }, CONTACT_SENDS: { limit: send } }, origin, { headers });
    assert.equal(response.status, 403);
    assert.equal(limit.mock.calls.at(-1).arguments[0].key, key);
    assert.equal(mock.mock.calls.at(-1).arguments[1].body.get("remoteip"), ip);
  }
  assert.equal(send.mock.callCount(), 0);
});

test("Siteverify redirect cannot receive the secret or trigger delivery", async t => {
  const mock = t.mock.method(globalThis, "fetch", async () => Response.redirect("https://example.com/", 307));
  assert.equal((await submitSplit()).status, 503);
  assert.equal(mock.mock.callCount(), 1);
  assert.equal(mock.mock.calls[0].arguments[1].redirect, "manual");
});
