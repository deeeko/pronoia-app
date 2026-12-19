/*
 * Response headers shared by next.config.ts and the proxy. Private pages are
 * never cached by shared caches and never indexed.
 */

const SCRIPT_SRC =
  process.env.NODE_ENV === "development"
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  SCRIPT_SRC,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com",
  "connect-src 'self' https://ntotcqmzmdwjwilrjyxh.supabase.co wss://ntotcqmzmdwjwilrjyxh.supabase.co https://nominatim.openstreetmap.org https://overpass-api.de https://overpass.osm.ch https://overpass.kumi.systems https://router.project-osrm.org",
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()",
  },
] as const;

export const PRIVATE_HEADERS = [
  { key: "Cache-Control", value: "no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
] as const;

export const PRIVATE_PATH_PATTERNS = [
  "/app",
  "/app/:path*",
  "/responder",
  "/responder/:path*",
  "/doctor",
  "/doctor/:path*",
  "/team",
  "/team/:path*",
  "/c",
  "/c/:path*",
  "/join",
  "/join/:path*",
  "/consent",
  "/auth/status",
] as const;

export function isPrivatePath(pathname: string): boolean {
  return (
    pathname === "/app" ||
    pathname.startsWith("/app/") ||
    pathname === "/responder" ||
    pathname.startsWith("/responder/") ||
    pathname === "/doctor" ||
    pathname.startsWith("/doctor/") ||
    pathname === "/team" ||
    pathname.startsWith("/team/") ||
    pathname === "/c" ||
    pathname.startsWith("/c/") ||
    pathname === "/join" ||
    pathname.startsWith("/join/") ||
    pathname === "/consent" ||
    pathname === "/auth/status"
  );
}
