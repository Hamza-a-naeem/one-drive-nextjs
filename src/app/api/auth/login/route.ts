import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getRedis } from "@/lib/redis";
import { getMicrosoftAuthUrl } from "@/lib/onedrive";
import { config } from "@/lib/config";

export async function GET() {
  if (!config.microsoft.clientId || !config.microsoft.clientSecret) {
    return NextResponse.json(
      { error: "azure oauth not configured" },
      { status: 500 },
    );
  }

  const state = randomBytes(16).toString("hex");
  await getRedis().setex(`oauth:state:${state}`, 600, "1");

  const authUrl = getMicrosoftAuthUrl(state);
  return NextResponse.redirect(authUrl);
}
