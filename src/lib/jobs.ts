import { v4 as uuidv4 } from "uuid";
import { getRedis } from "./redis";
import type { ExportJob, ExportStatus } from "@/types";

const JOB_TTL_SECONDS = 60 * 60 * 24 * 30;

function jobKey(jobId: string) {
  return `export:job:${jobId}`;
}

function userJobsKey(userId: string) {
  return `export:user:${userId}:jobs`;
}

export async function createExportJob(
  userId: string,
  userEmail: string,
): Promise<ExportJob> {
  const now = new Date().toISOString();
  const job: ExportJob = {
    id: uuidv4(),
    userId,
    userEmail,
    status: "pending",
    totalFiles: 0,
    processedFiles: 0,
    s3Prefix: `exports/${userId}`,
    createdAt: now,
    updatedAt: now,
  };

  const redis = getRedis();
  await redis.setex(jobKey(job.id), JOB_TTL_SECONDS, JSON.stringify(job));
  await redis.lpush(userJobsKey(userId), job.id);
  await redis.expire(userJobsKey(userId), JOB_TTL_SECONDS);

  return job;
}

export async function getExportJob(jobId: string): Promise<ExportJob | null> {
  const raw = await getRedis().get(jobKey(jobId));
  if (!raw) return null;
  return JSON.parse(raw) as ExportJob;
}

export async function updateExportJob(
  jobId: string,
  updates: Partial<ExportJob>,
): Promise<ExportJob | null> {
  const job = await getExportJob(jobId);
  if (!job) return null;

  const updated: ExportJob = {
    ...job,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  await getRedis().setex(
    jobKey(jobId),
    JOB_TTL_SECONDS,
    JSON.stringify(updated),
  );
  return updated;
}

export async function setJobStatus(
  jobId: string,
  status: ExportStatus,
  extra?: Partial<ExportJob>,
): Promise<ExportJob | null> {
  return updateExportJob(jobId, { status, ...extra });
}

export async function listUserExportJobs(
  userId: string,
): Promise<ExportJob[]> {
  const redis = getRedis();
  const jobIds = await redis.lrange(userJobsKey(userId), 0, 49);
  const jobs: ExportJob[] = [];

  for (const jobId of jobIds) {
    const job = await getExportJob(jobId);
    if (job) jobs.push(job);
  }

  return jobs.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}
