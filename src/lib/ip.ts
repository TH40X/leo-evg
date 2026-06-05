import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * Best-effort client IP from proxy headers (the app runs behind a reverse
 * proxy in production). Falls back to a constant so the app still works locally.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) {
    // First entry is the original client.
    return fwd.split(",")[0]!.trim();
  }
  return h.get("x-real-ip") ?? "0.0.0.0";
}

/** Stable, non-reversible identifier for an IP (likes are per-IP, not per-user). */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "leo-evg-static-salt";
  return createHash("sha256").update(`${ip}:${salt}`).digest("hex");
}

export async function getClientIpHash(): Promise<string> {
  return hashIp(await getClientIp());
}
