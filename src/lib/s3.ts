import {
  PutObjectCommand,
  S3Client,
  type PutObjectCommandInput,
} from "@aws-sdk/client-s3";

let s3Client: S3Client | null = null;

function getAwsConfig() {
  return {
    region: process.env.AWS_REGION ?? "us-east-1",
    bucket: process.env.AWS_S3_BUCKET ?? "",
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  };
}

function getS3Client(): S3Client {
  if (!s3Client) {
    const aws = getAwsConfig();
    if (!aws.bucket || !aws.accessKeyId || !aws.secretAccessKey) {
      throw new Error("aws env vars missing — check .env.local and restart worker");
    }
    s3Client = new S3Client({
      region: aws.region,
      credentials: {
        accessKeyId: aws.accessKeyId,
        secretAccessKey: aws.secretAccessKey,
      },
    });
  }
  return s3Client;
}

export async function uploadToS3(
  key: string,
  body: Buffer | Uint8Array,
  contentType?: string,
): Promise<string> {
  const bucket = process.env.AWS_S3_BUCKET;
  if (!bucket) {
    throw new Error("AWS_S3_BUCKET not set");
  }

  const input: PutObjectCommandInput = {
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType ?? "application/octet-stream",
  };

  await getS3Client().send(new PutObjectCommand(input));
  return `s3://${bucket}/${key}`;
}

export function buildS3Key(
  userId: string,
  jobId: string,
  filePath: string,
): string {
  const sanitized = filePath.replace(/^\/+/, "").replace(/\\/g, "/");
  return `exports/${userId}/${jobId}/${sanitized}`;
}
