import crypto from "node:crypto";

export const TRACKER_COOKIE_NAME = "optik_tracker";

export interface TrackerClaims {
  tenantId: string;
  orderNumber: string;
  exp: number;
}

function getTrackerSecret(): string {
  const secret = process.env.TRACKER_SECRET ?? process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("TRACKER_SECRET_OR_BETTER_AUTH_SECRET_REQUIRED");
    }
    return "dev-only-optik-tracker-secret-change-me";
  }
  return secret;
}

export function signTrackerToken(params: {
  tenantId: string;
  orderNumber: string;
  ttlSeconds?: number;
}): string {
  const claims: TrackerClaims = {
    tenantId: params.tenantId,
    orderNumber: params.orderNumber,
    exp: Math.floor(Date.now() / 1000) + (params.ttlSeconds ?? 7 * 24 * 3600),
  };
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getTrackerSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyTrackerToken(
  token: string | undefined | null,
  expectedOrderNumber: string
): TrackerClaims | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getTrackerSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as TrackerClaims;
    if (!claims.tenantId || !claims.orderNumber || !claims.exp) return null;
    if (claims.exp < Math.floor(Date.now() / 1000)) return null;
    if (claims.orderNumber.toUpperCase() !== expectedOrderNumber.toUpperCase()) return null;
    return claims;
  } catch {
    return null;
  }
}
