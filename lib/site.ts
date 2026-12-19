/* The app's public address: NEXT_PUBLIC_SITE_URL, else the Vercel address, else localhost. */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/* The contact address shown on the public legal pages. */
export const CONTACT_EMAIL = "privacy@pronoia.app";
