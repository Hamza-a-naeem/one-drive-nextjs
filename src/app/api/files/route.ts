import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  listDriveChildren,
  refreshAccessToken,
} from "@/lib/onedrive";
import { updateSessionTokens } from "@/lib/session";

async function getValidAccessToken(session: Awaited<ReturnType<typeof getSession>>) {
  if (!session) return null;

  if (Date.now() < session.expiresAt - 60_000) {
    return session.accessToken;
  }

  const tokens = await refreshAccessToken(session.refreshToken);
  await updateSessionTokens(session.sessionId, tokens);
  return tokens.accessToken;
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not logged in" }, { status: 401 });
  }

  try {
    const accessToken = await getValidAccessToken(session);
    if (!accessToken) {
      return NextResponse.json({ error: "not logged in" }, { status: 401 });
    }

    const items = await listDriveChildren(accessToken);
    return NextResponse.json({
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        size: item.size,
        isFolder: Boolean(item.folder),
        mimeType: item.file?.mimeType,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "could not list files";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
