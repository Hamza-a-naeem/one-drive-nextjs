export type ExportStatus = "pending" | "processing" | "completed" | "failed";

export interface ExportJob {
  id: string;
  userId: string;
  userEmail: string;
  status: ExportStatus;
  totalFiles: number;
  processedFiles: number;
  s3Prefix: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OneDriveItem {
  id: string;
  name: string;
  size?: number;
  folder?: { childCount: number };
  file?: { mimeType: string };
  parentReference?: { path: string };
}

export interface UserSession {
  sessionId: string;
  userId: string;
  email: string;
  displayName: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface ExportQueuePayload {
  jobId: string;
  userId: string;
  sessionId: string;
}
