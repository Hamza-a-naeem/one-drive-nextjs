import { NextRequest, NextResponse } from "next/server";
import { getSession, isAdmin } from "@/lib/session";
import { createExportJob } from "@/lib/jobs";
import { enqueueExportJob } from "@/lib/queue";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not logged in" }, { status: 401 });
  }

  const adminHeader = request.headers.get("x-admin-secret");
  if (!isAdmin(session.email, adminHeader)) {
    return NextResponse.json({ error: "admin only" }, { status: 403 });
  }

  try {
    const job = await createExportJob(session.userId, session.email);
    await enqueueExportJob({
      jobId: job.id,
      userId: session.userId,
      sessionId: session.sessionId,
    });

    return NextResponse.json({ job }, { status: 202 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
