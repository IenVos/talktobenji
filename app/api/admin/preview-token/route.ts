import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

/**
 * Geeft het preview-token terug, maar ALLEEN aan een ingelogde admin.
 * Verifieert de admin_session-cookie (HMAC-SHA256, zelfde patroon als de
 * andere admin API-routes). Het token zelf staat in PREVIEW_SECRET en gaat
 * nooit mee naar de publieke client-bundle (geen NEXT_PUBLIC-prefix).
 */
function verifySessionToken(token: string): boolean {
  const secret = process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "";
  const dotIndex = token.indexOf(".");
  if (dotIndex === -1) return false;

  const sessionId = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  if (!sessionId || !signature) return false;

  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(sessionId);
  const expected = hmac.digest("hex");

  if (signature.length !== expected.length) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature, "hex"),
      Buffer.from(expected, "hex")
    );
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const session = request.cookies.get("admin_session");
  if (!session?.value || !verifySessionToken(session.value)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ token: process.env.PREVIEW_SECRET ?? "" });
}
