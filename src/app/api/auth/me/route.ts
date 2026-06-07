import { NextResponse } from "next/server";
import { getSession, isAdmin } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.userId,
      email: session.email,
      displayName: session.displayName,
      isAdmin: isAdmin(session.email),
    },
  });
}
