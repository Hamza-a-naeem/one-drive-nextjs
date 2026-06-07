import "../loadEnv";
import { Worker } from "bullmq";
import { config } from "../lib/config";
import { EXPORT_QUEUE_NAME } from "../lib/queue";
import { getSessionById, updateSessionTokens } from "../lib/session";
import {
  downloadFile,
  listAllFiles,
  refreshAccessToken,
} from "../lib/onedrive";
import { setJobStatus, updateExportJob } from "../lib/jobs";
import { buildS3Key, uploadToS3 } from "../lib/s3";
import type { ExportQueuePayload } from "../types";

async function getAccessToken(sessionId: string): Promise<string> {
  const session = await getSessionById(sessionId);
  if (!session) {
    throw new Error("session expired, log in again");
  }

  if (Date.now() < session.expiresAt - 60_000) {
    return session.accessToken;
  }

  const tokens = await refreshAccessToken(session.refreshToken);
  await updateSessionTokens(sessionId, tokens);
  return tokens.accessToken;
}

async function processExport(payload: ExportQueuePayload) {
  const { jobId, userId, sessionId } = payload;

  await setJobStatus(jobId, "processing");

  const accessToken = await getAccessToken(sessionId);
  const files = await listAllFiles(accessToken);

  await updateExportJob(jobId, {
    totalFiles: files.length,
    processedFiles: 0,
    s3Prefix: `exports/${userId}/${jobId}`,
  });

  let processed = 0;

  for (const file of files) {
    const { buffer, contentType } = await downloadFile(accessToken, file.id);
    const s3Key = buildS3Key(userId, jobId, file.path);
    await uploadToS3(s3Key, buffer, contentType);

    processed += 1;
    await updateExportJob(jobId, { processedFiles: processed });
  }

  await setJobStatus(jobId, "completed", {
    processedFiles: processed,
    totalFiles: files.length,
  });
}

console.log("worker started");
console.log(`redis: ${config.redis.url}`);
console.log(`queue: ${EXPORT_QUEUE_NAME}`);

const worker = new Worker<ExportQueuePayload>(
  EXPORT_QUEUE_NAME,
  async (job) => {
    console.log(`processing ${job.data.jobId}`);
    await processExport(job.data);
    console.log(`done ${job.data.jobId}`);
  },
  {
    connection: { url: config.redis.url },
    concurrency: 2,
  },
);

worker.on("failed", async (job, err) => {
  console.error(`job ${job?.data.jobId} failed:`, err.message);
  if (job?.data.jobId) {
    await setJobStatus(job.data.jobId, "failed", {
      error: err.message,
    });
  }
});

worker.on("error", (err) => {
  console.error("Worker error:", err);
});

process.on("SIGINT", async () => {
  console.log("shutting down");
  await worker.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("shutting down");
  await worker.close();
  process.exit(0);
});
