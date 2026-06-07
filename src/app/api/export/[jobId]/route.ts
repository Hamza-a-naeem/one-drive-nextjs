import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getExportJob } from "@/lib/jobs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not logged in" }, { status: 401 });
  }

  const { jobId } = await params;
  const job = await getExportJob(jobId);

  if (!job) {
    return NextResponse.json({ error: "job not found" }, { status: 404 });
  }

  if (job.userId !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ job });
}
