import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { listUserExportJobs } from "@/lib/jobs";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not logged in" }, { status: 401 });
  }

  const jobs = await listUserExportJobs(session.userId);
  return NextResponse.json({ jobs });
}
