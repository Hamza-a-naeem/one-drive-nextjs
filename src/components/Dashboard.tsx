"use client";

import { useCallback, useEffect, useState } from "react";
import { ExportProgress, ExportStatusBadge } from "./ExportStatusBadge";
import type { ExportJob } from "@/types";

interface DriveFile {
  id: string;
  name: string;
  size?: number;
  isFolder: boolean;
  mimeType?: string;
}

interface UserInfo {
  id: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
}

function formatBytes(bytes?: number) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ isFolder }: { isFolder: boolean }) {
  if (isFolder) {
    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h4l2 2h6a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/60 bg-white/80 p-5 shadow-sm backdrop-blur-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function Dashboard() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [jobs, setJobs] = useState<ExportJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAuth = useCallback(async () => {
    const res = await fetch("/api/auth/me");
    const data = await res.json();
    if (data.authenticated) {
      setUser(data.user);
      return true;
    }
    setUser(null);
    return false;
  }, []);

  const fetchFiles = useCallback(async () => {
    const res = await fetch("/api/files");
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to load OneDrive files");
      return;
    }
    const data = await res.json();
    setFiles(data.items ?? []);
  }, []);

  const fetchJobs = useCallback(async () => {
    const res = await fetch("/api/export/list");
    if (!res.ok) return;
    const data = await res.json();
    setJobs(data.jobs ?? []);
  }, []);

  useEffect(() => {
    async function init() {
      setLoading(true);
      const authed = await fetchAuth();
      if (authed) {
        await Promise.all([fetchFiles(), fetchJobs()]);
      }
      setLoading(false);
    }
    init();
  }, [fetchAuth, fetchFiles, fetchJobs]);

  useEffect(() => {
    const hasActive = jobs.some(
      (j) => j.status === "pending" || j.status === "processing",
    );
    if (!hasActive) return;
    const interval = setInterval(fetchJobs, 3000);
    return () => clearInterval(interval);
  }, [jobs, fetchJobs]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlError = params.get("error");
    if (urlError) {
      setError(decodeURIComponent(urlError));
      window.history.replaceState({}, "", "/");
    }
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setFiles([]);
    setJobs([]);
  }

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const res = await fetch("/api/export", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Export failed");
      await fetchJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-slate-200 border-t-blue-600" />
          <p className="text-sm text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#dbeafe_0%,_#f4f6fb_50%,_#f4f6fb_100%)]" />
        <div className="animate-fade-up relative w-full max-w-md rounded-3xl border border-white/70 bg-white/90 p-10 shadow-xl shadow-slate-200/60 backdrop-blur">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 shadow-lg shadow-blue-200">
            <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900">
            OneDrive → S3
          </h1>
          <p className="mt-3 text-center text-sm leading-relaxed text-slate-500">
            Sign in with Microsoft to view OneDrive files and run exports.
          </p>
          {error && (
            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
          <a
            href="/api/auth/login"
            className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#0078d4] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-[#106ebe] hover:shadow-lg"
          >
            <svg className="h-4 w-4" viewBox="0 0 23 23" fill="currentColor">
              <path d="M0 0h10.5v10.5H0V0zm12.5 0H23v10.5H12.5V0zM0 12.5h10.5V23H0V12.5zm12.5 0H23V23H12.5V12.5z" />
            </svg>
            Connect OneDrive
          </a>
        </div>
      </div>
    );
  }

  const completedJobs = jobs.filter((j) => j.status === "completed").length;
  const activeJob = jobs.find(
    (j) => j.status === "pending" || j.status === "processing",
  );
  const initials = user.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,_#dbeafe_0%,_transparent_50%),radial-gradient(ellipse_at_bottom_left,_#ecfdf5_0%,_transparent_50%)]" />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <header className="animate-fade-up mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-bold text-white shadow-md">
              {initials}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                OneDrive → S3
              </h1>
              <p className="text-sm text-slate-500">
                {user.displayName} · {user.email}
                {user.isAdmin && (
                  <span className="ml-2 rounded-md bg-violet-100 px-1.5 py-0.5 text-xs font-medium text-violet-700">
                    Admin
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
          >
            Disconnect
          </button>
        </header>

        {error && (
          <div className="animate-fade-up mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="animate-fade-up mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Files" value={files.length} hint="Root folder" />
          <StatCard label="Exports" value={jobs.length} />
          <StatCard label="Done" value={completedJobs} />
        </div>

        {user.isAdmin && (
          <section
            className="animate-fade-up mb-8 overflow-hidden rounded-2xl border border-emerald-200/60 bg-gradient-to-r from-emerald-50 to-teal-50 shadow-sm"
            style={{ animationDelay: "0.05s" }}
          >
            <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Export to S3
                </h2>
                <p className="mt-1 max-w-lg text-sm text-slate-600">
                  Grabs all files from OneDrive and uploads them to your bucket.
                  Runs in the background.
                </p>
              </div>
              <button
                onClick={handleExport}
                disabled={exporting || Boolean(activeJob)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-200 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {exporting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Starting...
                  </>
                ) : activeJob ? (
                  "Export running"
                ) : (
                  <>
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Export to S3
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        <div
          className="animate-fade-up grid gap-6 lg:grid-cols-2"
          style={{ animationDelay: "0.1s" }}
        >
          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="font-semibold text-slate-900">Export history</h2>
              <p className="text-xs text-slate-400">Polls every 3s while a job is active</p>
            </div>
            {jobs.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-sm text-slate-500">Nothing exported yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {jobs.map((job) => (
                  <div key={job.id} className="px-6 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800">
                          {new Date(job.createdAt).toLocaleString()}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                          {job.s3Prefix}
                        </p>
                        {job.error && (
                          <p className="mt-2 text-xs text-rose-600">{job.error}</p>
                        )}
                        <ExportProgress
                          processed={job.processedFiles}
                          total={job.totalFiles}
                          status={job.status}
                        />
                      </div>
                      <ExportStatusBadge status={job.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="font-semibold text-slate-900">OneDrive files</h2>
              <p className="text-xs text-slate-400">Root folder</p>
            </div>
            {files.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <p className="text-sm text-slate-500">Root folder is empty</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-50">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between gap-3 px-6 py-3.5 transition hover:bg-slate-50/80"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileIcon isFolder={file.isFolder} />
                      <span className="truncate text-sm font-medium text-slate-800">
                        {file.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-slate-400">
                      {formatBytes(file.size)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
