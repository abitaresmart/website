const origin = "https://abitaresmart.com";
const maxBytes = 32768;

function reply(status, error) {
  return Response.json(error ? { ok: false, error } : { ok: true }, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": origin,
      ...(status === 405 && { Allow: "POST" }),
    },
  });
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
  return new URLSearchParams(new TextDecoder().decode(bytes.subarray(0, length)));
}

// Email Routing and its verified destinations belong to the domain's account.
async function deliver(env, mail) {
  if (!env.CROSS_ACCOUNT) return env.EMAIL.send(mail);
  const response = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" + env.EMAIL_ACCOUNT_ID + "/email/sending/send",
    {
      method: "POST",
      redirect: "error",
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
  if (!success || !(result?.delivered?.length || result?.queued?.length)) {
    throw new Error("Email not accepted");
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowedHost = env.CROSS_ACCOUNT
      ? /^https:\/\/abitaresmart-contact\.[a-z0-9-]+\.workers\.dev$/.test(url.origin)
      : url.origin === origin;
    if (!allowedHost || url.pathname !== "/api/contact") return reply(404, "path");
    if (request.method !== "POST") return reply(405, "method");
    if (request.headers.get("origin") !== origin) return reply(403, "origin");
    if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
      return reply(415, "format");
    }
    const mailConfigured = env.CROSS_ACCOUNT
      ? env.EMAIL_API_TOKEN && /^[a-f0-9]{32}$/i.test(env.EMAIL_ACCOUNT_ID)
      : env.EMAIL;
    if (!mailConfigured || !env.CONTACT_TO || !env.TURNSTILE_SECRET) return reply(503, "unavailable");

    const form = await readForm(request);
    if (!form) return reply(413, "size");
    const field = name => (form.get(name) || "").trim();
    const email = field("email");
    const location = field("location");
    const message = field("message");
    const language = field("language");
    const topic = field("topic");
    const service = field("service");
    const token = field("cf-turnstile-response");

    // Only the validated reply address goes into an email header.
    if (!["it", "en"].includes(language) || !location || location.length > 160 ||
        !message || message.length > 3000 || service.length > 160 || topic.length > 160 ||
        /[\r\n\0]/.test(location + service + topic) ||
        email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
      return reply(400, "invalid");
    }
    if (!token || token.length > 2048) return reply(403, "challenge");

    try {
      const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token }),
        signal: AbortSignal.timeout(8000),
      });
      if (!verification.ok) return reply(503, "unavailable");
      const check = await verification.json();
      if (check.success !== true || check.hostname !== new URL(origin).hostname || check.action !== "contact") {
        return reply(403, "challenge");
      }

      await deliver(env, {
        to: env.CONTACT_TO,
        from: { name: "AbitareSmart", email: "sito@abitaresmart.com" },
        replyTo: email,
        subject: language === "it" ? "AbitareSmart · Nuova richiesta" : "AbitareSmart · New enquiry",
        text: [
          "Email: " + email,
          "Comune / Town: " + location,
          "Lingua / Language: " + language,
          "Servizio / Topic: " + (service || topic || "—"),
          "", message,
        ].join("\n"),
      });
      return reply(200);
    } catch {
      // Never log form details or return mail provider diagnostics to the visitor.
      return reply(503, "unavailable");
    }
  },
};
