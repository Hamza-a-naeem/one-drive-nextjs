import { NextRequest, NextResponse } from "next/server";
import { getRedis } from "@/lib/redis";
import { exchangeCodeForTokens, getUserProfile } from "@/lib/onedrive";
import { createSession } from "@/lib/session";
import { config } from "@/lib/config";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${config.appUrl}?error=${encodeURIComponent(error)}`,
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(`${config.appUrl}?error=missing_code`);
  }

  const stateValid = await getRedis().get(`oauth:state:${state}`);
  if (!stateValid) {
    return NextResponse.redirect(`${config.appUrl}?error=invalid_state`);
  }
  await getRedis().del(`oauth:state:${state}`);

  try {
    const tokens = await exchangeCodeForTokens(code);
    const profile = await getUserProfile(tokens.accessToken);

    await createSession({
      userId: profile.id,
      email: profile.mail ?? profile.userPrincipalName,
      displayName: profile.displayName,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
    });

    return NextResponse.redirect(`${config.appUrl}?connected=true`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Authentication failed";
    return NextResponse.redirect(
      `${config.appUrl}?error=${encodeURIComponent(message)}`,
    );
  }
}
