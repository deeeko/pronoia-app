import { NextResponse } from "next/server";

/*
 * Starts Google sign-in. The Google OAuth client is connected in phase B;
 * until then the person lands on the sign-in page with a plain explanation
 * and nothing is saved.
 */
export function GET(request: Request) {
  return NextResponse.redirect(new URL("/signin?problem=failed&reason=not-ready", request.url));
}
