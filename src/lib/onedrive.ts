import { config } from "./config";
import type { OneDriveItem } from "@/types";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

export interface GraphTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export function getMicrosoftAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: config.microsoft.clientId,
    response_type: "code",
    redirect_uri: config.microsoft.redirectUri,
    response_mode: "query",
    scope: config.microsoft.scopes.join(" "),
    state,
  });

  return `https://login.microsoftonline.com/${config.microsoft.tenantId}/oauth2/v2.0/authorize?${params}`;
}

export async function exchangeCodeForTokens(
  code: string,
): Promise<GraphTokens & { idTokenClaims?: Record<string, unknown> }> {
  const body = new URLSearchParams({
    client_id: config.microsoft.clientId,
    client_secret: config.microsoft.clientSecret,
    code,
    redirect_uri: config.microsoft.redirectUri,
    grant_type: "authorization_code",
    scope: config.microsoft.scopes.join(" "),
  });

  const response = await fetch(
    `https://login.microsoftonline.com/${config.microsoft.tenantId}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  const data = await response.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

export async function refreshAccessToken(
  refreshToken: string,
): Promise<GraphTokens> {
  const body = new URLSearchParams({
    client_id: config.microsoft.clientId,
    client_secret: config.microsoft.clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
    scope: config.microsoft.scopes.join(" "),
  });

  const response = await fetch(
    `https://login.microsoftonline.com/${config.microsoft.tenantId}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token refresh failed: ${error}`);
  }

  const data = await response.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

async function graphFetch<T>(
  accessToken: string,
  path: string,
): Promise<T> {
  const response = await fetch(`${GRAPH_BASE}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Graph API error (${response.status}): ${error}`);
  }

  return response.json() as Promise<T>;
}

export async function getUserProfile(accessToken: string) {
  return graphFetch<{ id: string; displayName: string; mail?: string; userPrincipalName: string }>(
    accessToken,
    "/me",
  );
}

export async function listDriveChildren(
  accessToken: string,
  itemId = "root",
): Promise<OneDriveItem[]> {
  const data = await graphFetch<{ value: OneDriveItem[] }>(
    accessToken,
    `/me/drive/items/${itemId}/children?$select=id,name,size,folder,file,parentReference`,
  );
  return data.value;
}

export async function listAllFiles(
  accessToken: string,
): Promise<Array<OneDriveItem & { path: string }>> {
  const files: Array<OneDriveItem & { path: string }> = [];

  async function walk(itemId: string, currentPath: string) {
    const children = await listDriveChildren(accessToken, itemId);

    for (const item of children) {
      const itemPath = `${currentPath}/${item.name}`.replace(/\/+/g, "/");

      if (item.folder) {
        await walk(item.id, itemPath);
      } else if (item.file) {
        files.push({ ...item, path: itemPath });
      }
    }
  }

  await walk("root", "");
  return files;
}

export async function downloadFile(
  accessToken: string,
  itemId: string,
): Promise<{ buffer: Buffer; contentType: string }> {
  const response = await fetch(`${GRAPH_BASE}/me/drive/items/${itemId}/content`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    redirect: "follow",
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Download failed (${response.status}): ${error}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const contentType =
    response.headers.get("content-type") ?? "application/octet-stream";

  return { buffer: Buffer.from(arrayBuffer), contentType };
}
