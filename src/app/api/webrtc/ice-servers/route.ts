import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/get-current-user";

const STUN_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:global.stun.twilio.com:3478" },
];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "ورود لازم است" },
      { status: 401 },
    );
  }

  const turnUrls = (process.env.TURN_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter((url) => /^turns?:/.test(url))
    .slice(0, 10);
  const username = process.env.TURN_USERNAME?.trim();
  const credential = process.env.TURN_CREDENTIAL;
  const iceServers = [...STUN_SERVERS];

  if (turnUrls.length > 0 && username && credential) {
    for (const urls of turnUrls) {
      iceServers.push({ urls, username, credential });
    }
  }

  return NextResponse.json(
    { ok: true, iceServers },
    { headers: { "Cache-Control": "no-store" } },
  );
}
