import crypto from "node:crypto";
import { supabaseServer } from "@/lib/supabase-server";
import { getAllDiscoveredUrls, SITE_BASE_URL, getSitemapChunkUrls } from "@/lib/site-discovery";

export type IndexTrackingStatus = "pending" | "indexed" | "not_indexed";
export type QueueStatus = "queued" | "processing" | "done" | "failed";

type GoogleAccessToken = {
  accessToken: string;
  expiresAt: number;
};

type InspectionOutcome = "indexed" | "not_indexed" | "pending";

const INDEXING_API_SCOPE = "https://www.googleapis.com/auth/indexing";
const SEARCH_CONSOLE_SCOPE = "https://www.googleapis.com/auth/webmasters";
const DEFAULT_BATCH_LIMIT = 200;
const MAX_RETRY_COUNT = 5;
const RETRY_SCHEDULE_MS = [
  24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
];

let cachedIndexingToken: GoogleAccessToken | null = null;
let cachedSearchConsoleToken: GoogleAccessToken | null = null;

function getServiceAccountEmail() {
  return process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? process.env.GOOGLE_CLIENT_EMAIL ?? "";
}

function getServiceAccountPrivateKey() {
  return (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
}

function getSearchConsoleSiteUrl() {
  return process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL ?? SITE_BASE_URL;
}

function isGoogleIndexingConfigured() {
  return Boolean(getServiceAccountEmail() && getServiceAccountPrivateKey());
}

function nowIso() {
  return new Date().toISOString();
}

function nextRetryIso(retryCount: number) {
  const delay = RETRY_SCHEDULE_MS[Math.min(retryCount, RETRY_SCHEDULE_MS.length - 1)] ?? RETRY_SCHEDULE_MS[RETRY_SCHEDULE_MS.length - 1]!;
  return new Date(Date.now() + delay).toISOString();
}

function createSignedJwt(scope: string) {
  const clientEmail = getServiceAccountEmail();
  const privateKey = getServiceAccountPrivateKey();
  if (!clientEmail || !privateKey) {
    throw new Error("Google service account credentials are missing.");
  }

  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      iss: clientEmail,
      scope,
      aud: "https://oauth2.googleapis.com/token",
      exp: issuedAt + 3600,
      iat: issuedAt,
    }),
  ).toString("base64url");
  const unsigned = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = signer.sign(privateKey).toString("base64url");
  return `${unsigned}.${signature}`;
}

async function getGoogleAccessToken(scope: string) {
  const cache = scope === INDEXING_API_SCOPE ? cachedIndexingToken : cachedSearchConsoleToken;
  if (cache && cache.expiresAt > Date.now() + 60_000) {
    return cache.accessToken;
  }

  const assertion = createSignedJwt(scope);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to mint Google access token (${response.status}).`);
  }

  const payload = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!payload.access_token) {
    throw new Error("Google access token response was missing access_token.");
  }

  const token = {
    accessToken: payload.access_token,
    expiresAt: Date.now() + (payload.expires_in ?? 3600) * 1000,
  };

  if (scope === INDEXING_API_SCOPE) {
    cachedIndexingToken = token;
  } else {
    cachedSearchConsoleToken = token;
  }

  return token.accessToken;
}

async function publishUrlUpdate(url: string) {
  const token = await getGoogleAccessToken(INDEXING_API_SCOPE);
  const response = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url,
      type: "URL_UPDATED",
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`Google Indexing API rejected ${url}: ${response.status} ${details}`.trim());
  }

  return response.json().catch(() => null);
}

function inferInspectionStatus(payload: unknown): InspectionOutcome {
  const result = payload as {
    inspectionResult?: {
      indexStatusResult?: {
        verdict?: string;
        coverageState?: string;
      };
    };
  };
  const verdict = result.inspectionResult?.indexStatusResult?.verdict?.toLowerCase() ?? "";
  const coverage = result.inspectionResult?.indexStatusResult?.coverageState?.toLowerCase() ?? "";
  if (coverage.includes("indexed") && !coverage.includes("not indexed")) {
    return "indexed";
  }
  if (coverage.includes("not indexed")) {
    return "not_indexed";
  }
  if (verdict === "pass") {
    return "indexed";
  }
  return "pending";
}

async function inspectUrlStatus(url: string): Promise<InspectionOutcome> {
  if (!isGoogleIndexingConfigured() || !getSearchConsoleSiteUrl()) {
    return "pending";
  }

  const token = await getGoogleAccessToken(SEARCH_CONSOLE_SCOPE);
  const response = await fetch("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inspectionUrl: url,
      siteUrl: getSearchConsoleSiteUrl(),
    }),
  });

  if (!response.ok) {
    return "pending";
  }

  const payload = await response.json().catch(() => null);
  return inferInspectionStatus(payload);
}

async function trackingRowsForUrls(urls: string[]) {
  const result = await supabaseServer
    .from("index_tracking")
    .select("url,status,retry_count,next_retry_at,submitted_at,last_checked,last_indexed_at")
    .in("url", urls);
  return result.data ?? [];
}

export async function syncIndexInventory() {
  const discovered = getAllDiscoveredUrls();
  const existingRows = await trackingRowsForUrls(discovered);
  const existingUrls = new Set(existingRows.map((row) => row.url));
  const newRows = discovered
    .filter((url) => !existingUrls.has(url))
    .map((url) => ({
      url,
      status: "pending",
      retry_count: 0,
      submitted_at: null,
      last_checked: null,
      last_indexed_at: null,
      next_retry_at: nowIso(),
      created_at: nowIso(),
      updated_at: nowIso(),
    }));

  if (newRows.length > 0) {
    await supabaseServer.from("index_tracking").upsert(newRows, { onConflict: "url" });
  }

  let enqueued = 0;
  for (const row of newRows) {
    const created = await enqueueUrlForIndexing(row.url, "url_updated", "new_inventory");
    if (created) {
      enqueued += 1;
    }
  }

  return {
    discoveredCount: discovered.length,
    newCount: newRows.length,
    enqueued,
  };
}

export async function enqueueUrlForIndexing(url: string, action = "url_updated", reason = "manual") {
  const existing = await supabaseServer
    .from("index_queue")
    .select("id")
    .eq("url", url)
    .eq("action", action)
    .in("status", ["queued", "processing"])
    .maybeSingle();

  if (existing.data?.id) {
    return false;
  }

  const inserted = await supabaseServer.from("index_queue").insert({
    url,
    action,
    reason,
    status: "queued",
    available_at: nowIso(),
    attempts: 0,
    created_at: nowIso(),
    updated_at: nowIso(),
  });

  return !inserted.error;
}

export async function enqueueDueRetries(limit = DEFAULT_BATCH_LIMIT) {
  const due = await supabaseServer
    .from("index_tracking")
    .select("url,retry_count,status,next_retry_at,last_checked,submitted_at")
    .lt("retry_count", MAX_RETRY_COUNT)
    .in("status", ["pending", "not_indexed"])
    .lte("next_retry_at", nowIso())
    .order("next_retry_at", { ascending: true })
    .limit(limit);

  let enqueued = 0;
  for (const row of due.data ?? []) {
    const created = await enqueueUrlForIndexing(row.url, "url_updated", row.status === "not_indexed" ? "retry_not_indexed" : "retry_pending");
    if (created) {
      enqueued += 1;
    }
  }

  return { eligible: due.data?.length ?? 0, enqueued };
}

export async function enqueueStaleIndexedPages(limit = DEFAULT_BATCH_LIMIT) {
  const threshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const stale = await supabaseServer
    .from("index_tracking")
    .select("url")
    .eq("status", "indexed")
    .lt("submitted_at", threshold)
    .order("submitted_at", { ascending: true })
    .limit(limit);

  let enqueued = 0;
  for (const row of stale.data ?? []) {
    const created = await enqueueUrlForIndexing(row.url, "url_updated", "stale_refresh");
    if (created) {
      enqueued += 1;
    }
  }
  return { eligible: stale.data?.length ?? 0, enqueued };
}

export async function processIndexQueue(limit = DEFAULT_BATCH_LIMIT) {
  if (!isGoogleIndexingConfigured()) {
    return {
      processed: 0,
      succeeded: 0,
      failed: 0,
      skipped: true,
      reason: "Google Indexing API credentials are missing.",
    };
  }

  const rows = await supabaseServer
    .from("index_queue")
    .select("id,url,action,attempts")
    .eq("status", "queued")
    .lte("available_at", nowIso())
    .order("created_at", { ascending: true })
    .limit(limit);

  let succeeded = 0;
  let failed = 0;

  for (const row of rows.data ?? []) {
    await supabaseServer
      .from("index_queue")
      .update({ status: "processing", updated_at: nowIso() })
      .eq("id", row.id);

    try {
      await publishUrlUpdate(row.url);
      await supabaseServer
        .from("index_queue")
        .update({
          status: "done",
          processed_at: nowIso(),
          updated_at: nowIso(),
          attempts: (row.attempts ?? 0) + 1,
          last_error: null,
        })
        .eq("id", row.id);
      await supabaseServer
        .from("index_tracking")
        .upsert(
          {
            url: row.url,
            status: "pending",
            submitted_at: nowIso(),
            retry_count: 0,
            last_error: null,
            updated_at: nowIso(),
            next_retry_at: nextRetryIso(0),
          },
          { onConflict: "url" },
        );
      succeeded += 1;
    } catch (error) {
      const attempt = (row.attempts ?? 0) + 1;
      await supabaseServer
        .from("index_queue")
        .update({
          status: attempt >= MAX_RETRY_COUNT ? "failed" : "queued",
          attempts: attempt,
          available_at: nextRetryIso(attempt - 1),
          last_error: String(error),
          updated_at: nowIso(),
        })
        .eq("id", row.id);
      await supabaseServer
        .from("index_tracking")
        .upsert(
          {
            url: row.url,
            status: "not_indexed",
            retry_count: attempt,
            last_checked: nowIso(),
            next_retry_at: nextRetryIso(attempt - 1),
            updated_at: nowIso(),
            last_error: String(error),
          },
          { onConflict: "url" },
        );
      failed += 1;
    }
  }

  return {
    processed: (rows.data ?? []).length,
    succeeded,
    failed,
    skipped: false,
  };
}

export async function inspectPendingIndexStatus(limit = DEFAULT_BATCH_LIMIT) {
  const rows = await supabaseServer
    .from("index_tracking")
    .select("url,retry_count")
    .in("status", ["pending", "not_indexed"])
    .order("last_checked", { ascending: true, nullsFirst: true })
    .limit(limit);

  let indexed = 0;
  let notIndexed = 0;
  let pending = 0;
  for (const row of rows.data ?? []) {
    const status = await inspectUrlStatus(row.url);
    const update = {
      status,
      last_checked: nowIso(),
      last_indexed_at: status === "indexed" ? nowIso() : null,
      retry_count: status === "indexed" ? 0 : row.retry_count ?? 0,
      last_error: status === "indexed" ? null : undefined,
      next_retry_at: status === "indexed" ? null : nextRetryIso(row.retry_count ?? 0),
      updated_at: nowIso(),
    };
    await supabaseServer.from("index_tracking").update(update).eq("url", row.url);
    if (status === "indexed") indexed += 1;
    else if (status === "not_indexed") notIndexed += 1;
    else pending += 1;
  }

  return {
    checked: (rows.data ?? []).length,
    indexed,
    notIndexed,
    pending,
  };
}

export async function pingSearchEngines() {
  const sitemapUrl = `${SITE_BASE_URL}/sitemap-index.xml`;
  const targets = [
    `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
    `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
  ];

  const results = await Promise.all(
    targets.map(async (target) => {
      try {
        const response = await fetch(target, { method: "GET" });
        return { target, ok: response.ok, status: response.status };
      } catch (error) {
        return { target, ok: false, status: 0, error: String(error) };
      }
    }),
  );

  return {
    sitemapUrl,
    results,
  };
}

export async function runIndexingCycle(options?: { batchLimit?: number }) {
  const batchLimit = options?.batchLimit ?? Number(process.env.SEO_INDEXING_BATCH_SIZE || DEFAULT_BATCH_LIMIT);
  const inventory = await syncIndexInventory();
  const retries = await enqueueDueRetries(batchLimit);
  const refresh = await enqueueStaleIndexedPages(Math.max(20, Math.floor(batchLimit / 2)));
  const processing = await processIndexQueue(batchLimit);
  const inspection = await inspectPendingIndexStatus(Math.max(20, Math.floor(batchLimit / 2)));
  const ping = await pingSearchEngines();

  return {
    inventory,
    retries,
    refresh,
    processing,
    inspection,
    ping,
  };
}

export async function getIndexingOverview() {
  const [tracking, queue] = await Promise.all([
    supabaseServer.from("index_tracking").select("status", { count: "exact", head: false }),
    supabaseServer.from("index_queue").select("status,available_at,attempts,last_error", { count: "exact", head: false }).order("created_at", { ascending: false }).limit(50),
  ]);

  const statusCounts = (tracking.data ?? []).reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1;
    return acc;
  }, {});

  return {
    configured: isGoogleIndexingConfigured(),
    searchConsoleSiteUrl: getSearchConsoleSiteUrl(),
    discoveredUrlCount: getAllDiscoveredUrls().length,
    sitemapChunkCount: getSitemapChunkUrls().length,
    trackingCount: tracking.count ?? 0,
    queueCount: queue.count ?? 0,
    statusCounts,
    recentQueueItems: queue.data ?? [],
  };
}

export async function markSeoUrlUpdated(url: string, reason = "content_update") {
  const absoluteUrl = url.startsWith("http") ? url : `${SITE_BASE_URL}${url.startsWith("/") ? url : `/${url}`}`;

  await supabaseServer.from("index_tracking").upsert(
    {
      url: absoluteUrl,
      status: "pending",
      next_retry_at: nowIso(),
      updated_at: nowIso(),
    },
    { onConflict: "url" },
  );

  const queued = await enqueueUrlForIndexing(absoluteUrl, "url_updated", reason);
  return {
    url: absoluteUrl,
    queued,
  };
}
