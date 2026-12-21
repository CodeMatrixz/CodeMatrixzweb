import { isAdministrator, json, sameOrigin } from "./intake.js";

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

const style = "body{background:#fbfdfc;color:#0b1f2e;margin:0;padding:clamp(16px,5vw,64px);font:16px/1.6 system-ui,sans-serif}main{max-width:1000px;margin:auto}a{color:#1f7a4d}article{margin:16px 0;padding:20px;border:1px solid #dce9e2;border-radius:18px;background:white}h1,h2,p{margin:0 0 10px}p{overflow-wrap:anywhere}.message{white-space:pre-wrap}button{color:white;background:#1f7a4d;border:0;border-radius:20px;padding:8px 14px;font:inherit;cursor:pointer}";

function page(content, status = 200) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Code Matrixz Inbox</title><style>${style}</style><main><a href="/">Back to Code Matrixz</a><h1>Enquiries and applications</h1>${content}</main></html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function entry(row) {
  const id = encodeURIComponent(row.id);
  const info = [row.phone, row.address, row.experience == null ? "" : `${row.experience} months’ experience`]
    .filter(Boolean).map(escapeHtml).join(" · ");
  return `<article><h2>${escapeHtml(row.subject)}</h2>
  <p>${escapeHtml(row.kind)} · ${escapeHtml(row.status)} · ${escapeHtml(row.created_at)}</p>
  <p>${escapeHtml(row.name)} · <a href="mailto:${encodeURIComponent(row.email)}">${escapeHtml(row.email)}</a></p>
  ${info ? `<p>${info}</p>` : ""}
  <p class="message">${escapeHtml(row.message)}</p>
  ${row.kind === "application" ? `<p><a href="/admin/resume/${id}">Download PDF résumé</a></p>` : ""}
  ${row.status === "new" ? `<form method="post" action="/admin/review/${id}"><button type="submit">Mark as reviewed</button></form>` : ""}
  </article>`;
}

export async function admin(request, env, pathname) {
  if (!isAdministrator(request, env)) return page("<p>Administrator access is required.</p>", 403);
  if (!env.DB) return page("<p>The intake database is temporarily unavailable.</p>", 503);
  const match = pathname.match(/^\/admin\/(resume|review)\/([0-9a-f-]{36})$/);
  if (match?.[1] === "resume" && request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT data FROM application_resume WHERE intake_id = ? ORDER BY part",
    ).bind(match[2]).all();
    if (!results.length) return json({ message: "Résumé unavailable." }, 404);
    const pdf = Uint8Array.from(atob(results.map(row => row.data).join("")), c => c.charCodeAt(0));
    return new Response(pdf, { headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=resume.pdf",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
    } });
  }
  if (match?.[1] === "review" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ message: "Invalid request origin." }, 403);
    await env.DB.prepare("UPDATE business_intake SET status = 'reviewed' WHERE id = ?").bind(match[2]).run();
    return Response.redirect(new URL("/admin/", request.url), 303);
  }
  if (!["/admin", "/admin/"].includes(pathname) || request.method !== "GET") return json({ message: "Not found." }, 404);
  const rawOffset = Number(new URL(request.url).searchParams.get("offset"));
  const offset = Number.isSafeInteger(rawOffset) && rawOffset > 0 ? rawOffset : 0;
  const { results } = await env.DB.prepare(
    "SELECT id, kind, name, email, phone, subject, message, experience, address, status, created_at FROM business_intake ORDER BY created_at DESC, id DESC LIMIT 51 OFFSET ?",
  ).bind(offset).all();
  const prev = offset ? `<a href="/admin/?offset=${Math.max(0,offset-50)}">Previous page</a> ` : "";
  const next = results.length > 50 ? `<a href="/admin/?offset=${offset+50}">Next page</a>` : "";
  return page((results.length ? results.slice(0,50).map(entry).join("") : "<p>No submissions on this page.</p>") + prev + next);
}
