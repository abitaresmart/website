import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./contact.mjs";

const origin = "https://abitaresmart.com";
const valid = {
  language: "it", email: "guest+test@example.com", location: "Milano",
  message: "Luci & clima\nÈ possibile?", topic: "lighting", "cf-turnstile-response": "token",
};
const verified = { success: true, hostname: "abitaresmart.com", action: "contact" };

function submit(t, fields = {}, verification = verified, source = origin) {
  const request = new Request(origin + "/api/contact", {
    method: "POST", headers: { origin: source }, body: new URLSearchParams({ ...valid, ...fields }),
  });
  const send = t.mock.fn();
  const verify = t.mock.method(globalThis, "fetch", async () => Response.json(verification));
  const result = worker.fetch(request, {
    TURNSTILE_SECRET: "secret", CONTACT_TO: "team@example.com", EMAIL: { send },
  });
  return { send, verify, result };
}

test("forwards to the configured mailbox and preserves the visitor as Reply-To", async t => {
  const { send, verify, result } = submit(t, { to: "other@example.com" });
  assert.equal((await result).status, 200);
  assert.equal(verify.mock.calls[0].arguments[1].body.get("response"), "token");
  assert.equal(send.mock.callCount(), 1);
  const [email] = send.mock.calls[0].arguments;
  assert.equal(email.to, "team@example.com");
  assert.equal(email.replyTo, valid.email);
  assert.ok(email.text.includes(valid.topic) && email.text.includes(valid.message));
});

for (const [label, fields, status] of [
  ["missing token", { "cf-turnstile-response": "" }, 403],
  ["bad email", { email: "a@b.it\r\nBcc: other@example.com" }, 400],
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
  const { send, result } = submit(t, { language: "en", service: "Renovation" });
  send.mock.mockImplementation(() => { throw new Error("private provider details"); });
  const response = await result;
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, error: "unavailable" });
  assert.match(send.mock.calls[0].arguments[0].text, /Renovation/);
});

const endpoint = "https://abitaresmart-contact.example.workers.dev/api/contact";
const split = {
  CROSS_ACCOUNT: true, EMAIL_ACCOUNT_ID: "a".repeat(32), EMAIL_API_TOKEN: "mock",
  TURNSTILE_SECRET: "secret", CONTACT_TO: "team@example.com",
};

function submitSplit(overrides = {}, source = origin) {
  return worker.fetch(new Request(endpoint, {
    method: "POST", headers: { origin: source }, body: new URLSearchParams(valid),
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
  const [url, options] = mock.mock.calls[1].arguments;
  assert.equal(url, "https://api.cloudflare.com/client/v4/accounts/" + split.EMAIL_ACCOUNT_ID + "/email/sending/send");
  assert.equal(options.headers.Authorization, "Bearer mock");
  const mail = JSON.parse(options.body);
  assert.equal(mail.from.address, "sito@abitaresmart.com");
  assert.equal(mail.to, split.CONTACT_TO);
  assert.equal(mail.reply_to, valid.email);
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
