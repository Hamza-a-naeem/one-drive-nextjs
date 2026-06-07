import { Queue } from "bullmq";
import { config } from "./config";
import type { ExportQueuePayload } from "@/types";

export const EXPORT_QUEUE_NAME = "onedrive-export";

let exportQueue: Queue<ExportQueuePayload> | null = null;

export function getExportQueue(): Queue<ExportQueuePayload> {
  if (!exportQueue) {
    exportQueue = new Queue<ExportQueuePayload>(EXPORT_QUEUE_NAME, {
      connection: { url: config.redis.url },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });
  }
  return exportQueue;
}

export async function enqueueExportJob(
  payload: ExportQueuePayload,
): Promise<string> {
  const job = await getExportQueue().add("export", payload, {
    jobId: payload.jobId,
  });
  return job.id ?? payload.jobId;
}
