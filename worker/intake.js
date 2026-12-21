export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ENQUIRY_BYTES = 24_000;
const MAX_APPLICATION_BYTES = 4_245_000;
const MAX_RESUME_BYTES = 3 * 1024 * 1024;
const RESUME_PART_SIZE = 160_000;

export function json(value, status = 200, extra = {}) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ...extra },
  });
}

export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return origin === new URL(request.url).origin && request.headers.get("Sec-Fetch-Site") !== "cross-site";
}

export function isAdministrator(request, env) {
  const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  return Boolean(
    email &&
    request.headers.get("oai-authenticated-user-id") &&
    env.ADMIN_EMAIL?.split(",").some(address => address.trim().toLowerCase() === email),
  );
}

async function readBody(request, maxBytes) {
  const type = request.headers.get("Content-Type") || "";
  if (!/^application\/json(?:;|$)/i.test(type)) throw new Error("Send a JSON request.");
  if (Number(request.headers.get("Content-Length")) > maxBytes) throw new Error("The request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("The request is empty.");
  let size = 0;
  const decoder = new TextDecoder();
  let body = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error("The request is too large.");
    }
    body += decoder.decode(value, { stream: true });
  }
  try {
    const values = JSON.parse(body + decoder.decode());
    if (values && Object.getPrototypeOf(values) === Object.prototype) return values;
  } catch {
    // Return the same validation message for malformed or non-object JSON.
  }
  throw new Error("The request contains invalid JSON.");
}

const field = (values, name, max) => {
  if (typeof values[name] !== "string") return "";
  const value = values[name].trim();
  return value.length <= max ? value : "";
};

function validate(body, application, business) {
  const name = field(body, application ? "fullName" : "name", 120);
  const email = field(body, "email", 254).toLowerCase();
  const rawPhone = field(body, "phone", 45);
  const digits = rawPhone.replace(/\D/g, "");
  const message = field(body, application ? "coverLetter" : "message", 10_000);
  if (name.length < 2 || !EMAIL_PATTERN.test(email)) throw new Error("Enter a valid name and email address.");
  if ((rawPhone || application) && (digits.length < 10 || digits.length > 15)) {
    throw new Error("Enter a valid phone number.");
  }
  if (!application) {
    const service = field(body, "service", 80);
    const subject = Object.hasOwn(business.services, service) ? business.services[service] : null;
    if (!subject || !message) throw new Error("Choose a service and enter your project details.");
    return { name, email, phone: rawPhone || null, subject, message };
  }

  const position = field(body, "position", 100);
  const address = field(body, "address", 500);
  const experience = field(body, "experience", 3);
  if (!business.positions.includes(position)) throw new Error("Select a current position.");
  if (!/^\d{1,3}$/.test(experience) || Number(experience) > 360 || address.length < 10 || message.length < 50) {
    throw new Error("Enter your experience, complete address, and a cover letter of at least 50 characters.");
  }
  const resume = field(body, "resume", Math.ceil(MAX_RESUME_BYTES / 3) * 4);
  if (!/^JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(resume) || resume.length % 4 !== 0) {
    throw new Error("Upload a valid PDF résumé of 3 MB or less.");
  }
  const bytes = atob(resume);
  if (bytes.length > MAX_RESUME_BYTES || !bytes.startsWith("%PDF-")) {
    throw new Error("Upload a valid PDF résumé of 3 MB or less.");
  }
  return { name, email, phone: rawPhone, subject: position, message, address, experience: Number(experience), resume };
}

async function notify(env, business, application, id, url) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return;
  const inbox = new URL("/admin/", url);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": id,
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [env.INTAKE_NOTIFICATION_EMAIL || business.consultationEmail],
      subject: application ? "New Code Matrixz application" : "New Code Matrixz enquiry",
      text: `A new submission is ready for review. Reference: ${id}\n${inbox}`,
    }),
  });
  if (!response.ok) throw new Error("Notification provider returned an error.");
}

export async function receive(request, env, ctx, application, business) {
  if (!sameOrigin(request)) return json({ message: "Submit this form from the website." }, 403);
  if (!env.DB) return json({ message: "The intake service is temporarily unavailable. Please try again." }, 503);
  let values;
  try {
    const body = await readBody(request, application ? MAX_APPLICATION_BYTES : MAX_ENQUIRY_BYTES);
    if (body._honeypot) return json({ message: "The request could not be accepted." }, 422);
    values = validate(body, application, business);
  } catch (error) {
    return json({ message: error.message }, 422);
  }
  const id = crypto.randomUUID();
  const kind = application ? "application" : "enquiry";
  const createdAt = new Date().toISOString();
  try {
    const statements = [env.DB.prepare(
      "INSERT INTO business_intake (id, kind, name, email, phone, subject, message, experience, address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(id, kind, values.name, values.email, values.phone, values.subject, values.message,
      values.experience ?? null, values.address ?? null, createdAt)];
    if (values.resume) {
      for (let offset = 0; offset < values.resume.length; offset += RESUME_PART_SIZE) {
        statements.push(env.DB.prepare("INSERT INTO application_resume (intake_id, part, data) VALUES (?, ?, ?)")
          .bind(id, offset / RESUME_PART_SIZE, values.resume.slice(offset, offset + RESUME_PART_SIZE)));
      }
    }
    await env.DB.batch(statements);
  } catch {
    return json({ message: "Your submission could not be saved. Please try again." }, 503);
  }
  if (ctx?.waitUntil) {
    ctx.waitUntil(notify(env, business, application, id, request.url).catch(() => console.error("Intake notification failed.")));
  }
  return json({ received: true, id }, 201);
}
