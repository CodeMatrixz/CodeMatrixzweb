import { admin } from "./admin.js";
import { json, receive } from "./intake.js";
import { assets, business } from "./assets.js";

const HTML_CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "media-src 'self' blob: data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function findAsset(pathname) {
  if (pathname === "/") return assets["/index.html"];
  const path = pathname.replace(/\/$/, "");
  return assets[path] || (path.lastIndexOf(".") <= path.lastIndexOf("/") && assets[path + ".html"]);
}

async function serveAsset(request, pathname) {
  const asset = findAsset(pathname);
  const [contentType, body, compressed] = asset || assets["/404.html"];
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": "private, max-age=0",
    "X-Content-Type-Options": "nosniff",
  };
  if (contentType.startsWith("text/html")) {
    headers["Content-Security-Policy"] = HTML_CONTENT_SECURITY_POLICY;
  }
  if (request.method === "HEAD") return new Response(null, { status: asset ? 200 : 404, headers });
  const bytes = Uint8Array.from(atob(body), c => c.charCodeAt(0));
  const content = compressed
    ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
    : bytes;
  return new Response(content, { status: asset ? 200 : 404, headers });
}

export default {
  async fetch(request, env, ctx) {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/business" && request.method === "GET") return json(business);
    if (pathname === "/api/contact" && request.method === "POST") return receive(request, env, ctx, false, business);
    if (pathname === "/api/careers" && request.method === "POST") return receive(request, env, ctx, true, business);
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return admin(request, env, pathname);
    if (pathname.startsWith("/api/")) return json({ message: "Not found." }, 404);
    if (request.method !== "GET" && request.method !== "HEAD") return json({ message: "Method not allowed." }, 405);
    return serveAsset(request, pathname);
  },
};
