const origin = "https://abitaresmart.com";
const splitOrigin = "https://abitaresmart-contact.abitaresmart.workers.dev";
const maxBytes = 32768;
const allowedFields = new Set(["language", "email", "location", "message", "topic", "service", "cf-turnstile-response"]);

function reply(status, error) {
  return Response.json(error ? { ok: false, error } : { ok: true }, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": origin,
      ...(status === 405 && { Allow: "POST" }),
      ...(status === 429 && { "Retry-After": "60" }),
    },
  });
}

// Group IPv6 privacy addresses by /64. Never use client-supplied forwarding
// chains. If Cloudflare removes IP headers, share one conservative bucket.
function sourceKey(ip) {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const [left, right] = ip.split("::");
  const start = left ? left.split(":") : [];
  const end = right ? right.split(":") : [];
  const groups = [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];
  return groups.slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(":") + "::/64";
}

async function permitted(binding, key) {
  const { success } = await binding.limit({ key });
  if (typeof success !== "boolean") throw new Error("Missing rate limit decision");
  return success;
}

// Read at most one small URL-encoded form, even without a Content-Length header.
async function readForm(request) {
  if (Number(request.headers.get("content-length")) > maxBytes) return null;
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  if (request.body) {
    for await (const chunk of request.body) {
      if (length + chunk.length > maxBytes) return null;
      bytes.set(chunk, length);
      length += chunk.length;
    }
  }
  const encoded = new TextDecoder().decode(bytes.subarray(0, length));
  if (encoded.split("&", allowedFields.size + 1).length > allowedFields.size ||
      /%(?![0-9a-f]{2})/i.test(encoded)) return {};
  const form = Object.create(null);
  for (const [name, value] of new URLSearchParams(encoded)) {
    if (!allowedFields.has(name) || Object.hasOwn(form, name) ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ufffd]/u.test(value) ||
        (name !== "message" && /[\r\n\t]/.test(value))) return {};
    form[name] = value.trim();
  }
  return form;
}

function validMailbox(email) {
  if (!email || email.length > 254) return false;
  const [local, domain, extra] = email.split("@");
  if (!local || !domain || extra !== undefined || local.length > 64 ||
      !/^[a-z0-9.!#$%&'*+/=?^_{|}~-]+$/i.test(local) ||
      local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  const labels = domain.split(".");
  return labels.length >= 2 && labels.every(label =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

// Email Routing and its verified destinations belong to the domain's account.
async function deliver(env, mail) {
  if (!env.CROSS_ACCOUNT) return env.EMAIL.send(mail);
  const response = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" + env.EMAIL_ACCOUNT_ID + "/email/sending/send",
    {
      method: "POST",
      // This Workers compatibility date supports manual redirects. Never forward
      // the bearer token to a redirect target. The response.ok check rejects 3xx.
      redirect: "manual",
      headers: { Authorization: "Bearer " + env.EMAIL_API_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: { name: mail.from.name, address: mail.from.email },
        to: mail.to, reply_to: mail.replyTo, subject: mail.subject, text: mail.text,
      }),
      signal: AbortSignal.timeout(9000),
    },
  );
  if (!response.ok) throw new Error("Email service unavailable");
  const { success, result } = await response.json();
  if (success !== true || !(result?.delivered?.length || result?.queued?.length)) {
    throw new Error("Email not accepted");
  }
}

export default {
  async fetch(request, env) {
    const endpoint = (env.CROSS_ACCOUNT ? splitOrigin : origin) + "/api/contact";
    if (request.url !== endpoint) return reply(404, "path");
    if (request.method !== "POST") return reply(405, "method");
    if (request.headers.get("origin") !== origin) return reply(403, "origin");
    if (request.headers.has("content-encoding") ||
        !/^application\/x-www-form-urlencoded(?:;\s*charset=(?:"utf-8"|utf-8))?$/i.test(request.headers.get("content-type"))) {
      return reply(415, "format");
    }
    const mailConfigured = env.CROSS_ACCOUNT
      ? env.EMAIL_API_TOKEN && /^[a-f0-9]{32}$/i.test(env.EMAIL_ACCOUNT_ID)
      : env.EMAIL;
    if (!mailConfigured || !validMailbox(env.CONTACT_TO) || !env.TURNSTILE_SECRET ||
        !env.CONTACT_ATTEMPTS || !env.CONTACT_SENDS || !env.CONTACT_INBOX) return reply(503, "unavailable");

    try {
      const ip = request.headers.get("CF-Connecting-IP");
      const key = sourceKey(ip);
      if (!await permitted(env.CONTACT_ATTEMPTS, key)) return reply(429, "rate_limited");

      const form = await readForm(request);
      if (!form) return reply(413, "size");
      const { email, location, message, language, topic = "", service = "", "cf-turnstile-response": token } = form;
      if (!["it", "en"].includes(language) || !validMailbox(email) ||
          !location || location.length > 160 || !message || message.length > 3000 ||
          service.length > 160 || (service && topic) || topic.length > 160 ||
          (topic && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(topic))) return reply(400, "invalid");
      if (!token || token.length > 2048 || /\s/.test(token)) return reply(403, "challenge");

      const proof = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
      if (ip) proof.set("remoteip", ip);
      const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        redirect: "manual",
        body: proof,
        signal: AbortSignal.timeout(8000),
      });
      if (!verification.ok) return reply(503, "unavailable");
      const check = await verification.json();
      if (check.success !== true || check.hostname !== new URL(origin).hostname || check.action !== "contact") {
        return reply(403, "challenge");
      }

      // Only verified visitors consume the shared inbox allowance.
      if (!await permitted(env.CONTACT_SENDS, key) ||
          !await permitted(env.CONTACT_INBOX, "inbox")) return reply(429, "rate_limited");

      await deliver(env, {
        to: env.CONTACT_TO,
        from: { name: "AbitareSmart", email: "info@abitaresmart.com" },
        replyTo: email,
        subject: language === "it" ? "AbitareSmart · Nuova richiesta" : "AbitareSmart · New enquiry",
        text: [
          "Email (non verificata / unverified): " + email,
          "Comune / Town: " + location,
          "Lingua / Language: " + language,
          "Servizio / Topic: " + (service || topic || "—"),
          "", "Messaggio / Message:", message,
        ].join("\n"),
      });
      return reply(200);
    } catch {
      // Never log form details or return mail provider diagnostics to the visitor.
      return reply(503, "unavailable");
    }
  },
};
