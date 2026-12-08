import { CloudSyncConfig, LifeOSData } from "@/types/life-os";

const CLOUD_CONFIG_KEY = "life-os-cloud-config-v1";

export interface SyncResponse {
  ok: boolean;
  status: "synced" | "pulled" | "error";
  message: string;
  syncedAt?: string;
  remoteData?: LifeOSData;
}

export function loadCloudConfig(): CloudSyncConfig {
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (!raw) {
      return { webAppUrl: "", secretPin: "", lastStatus: "idle" };
    }
    const parsed = JSON.parse(raw) as Partial<CloudSyncConfig>;
    return {
      webAppUrl: parsed.webAppUrl ?? "",
      secretPin: parsed.secretPin ?? "",
      lastSyncedAt: parsed.lastSyncedAt,
      lastStatus: parsed.lastStatus ?? "idle",
      lastMessage: parsed.lastMessage,
    };
  } catch {
    return { webAppUrl: "", secretPin: "", lastStatus: "idle" };
  }
}

export function saveCloudConfig(config: CloudSyncConfig): void {
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(config));
}

export function isCloudSyncConfigured(config: CloudSyncConfig): boolean {
  return validateConfig(config) === null;
}

export function parseUpdatedAtMs(iso?: string): number {
  if (!iso || typeof iso !== "string") return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function validateConfig(config: CloudSyncConfig): string | null {
  if (!config.webAppUrl.trim()) {
    return "Enter your Google Apps Script Web App URL first.";
  }
  try {
    const url = new URL(config.webAppUrl.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return "Web App URL must start with https://";
    }
  } catch {
    return "Invalid Web App URL format.";
  }
  if (!config.secretPin.trim()) {
    return "Secret PIN is required to authenticate with your script.";
  }
  return null;
}

/**
 * Sends Solace workspace state to Google Apps Script using text/plain to avoid
 * unnecessary CORS preflight failures on GAS Web App endpoints.
 */
async function postToGas(
  config: CloudSyncConfig,
  body: Record<string, unknown>
): Promise<SyncResponse> {
  const validationError = validateConfig(config);
  if (validationError) {
    return { ok: false, status: "error", message: validationError };
  }

  try {
    const response = await fetch(config.webAppUrl.trim(), {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return {
        ok: false,
        status: "error",
        message: `Endpoint returned HTTP ${response.status}`,
      };
    }

    const text = await response.text();
    let json: Record<string, unknown> = {};
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      return {
        ok: false,
        status: "error",
        message: "Received non-JSON response from Apps Script.",
      };
    }

    if (json.ok === false) {
      return {
        ok: false,
        status: "error",
        message:
          typeof json.error === "string"
            ? json.error
            : "Sync rejected by Apps Script backend.",
      };
    }

    const syncedAt = new Date().toISOString();
    const remoteData =
      json.payload && typeof json.payload === "object"
        ? (json.payload as LifeOSData)
        : undefined;

    return {
      ok: true,
      status: remoteData ? "pulled" : "synced",
      message:
        typeof json.message === "string"
          ? json.message
          : "Synced with Google Apps Script.",
      syncedAt,
      remoteData,
    };
  } catch (err) {
    return {
      ok: false,
      status: "error",
      message:
        err instanceof Error
          ? `Network error: ${err.message}`
          : "Unable to reach Google Apps Script URL.",
    };
  }
}

export async function pushToCloud(
  config: CloudSyncConfig,
  data: LifeOSData
): Promise<SyncResponse> {
  return postToGas(config, {
    action: "push",
    pin: config.secretPin.trim(),
    updatedAt: data.updatedAt,
    payload: data,
  });
}

export async function pullFromCloud(
  config: CloudSyncConfig
): Promise<SyncResponse> {
  return postToGas(config, {
    action: "pull",
    pin: config.secretPin.trim(),
  });
}

export async function syncNow(
  config: CloudSyncConfig,
  data: LifeOSData
): Promise<SyncResponse> {
  return postToGas(config, {
    action: "sync",
    pin: config.secretPin.trim(),
    updatedAt: data.updatedAt,
    payload: data,
  });
}
