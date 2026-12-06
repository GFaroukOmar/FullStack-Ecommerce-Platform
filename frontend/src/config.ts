// src/services/configService.ts
export interface AppConfig {
  API_BASE_URL: string;
  CURRENCY: string;
}

let config: AppConfig | null = null;

// Load config once at runtime
export async function loadConfig(): Promise<AppConfig> {
  if (config) return config; // already loaded

  const res = await fetch("/config.json");
  if (!res.ok) throw new Error(`Failed to load config: ${res.status}`);
  const data: AppConfig = await res.json();
  config = Object.freeze(data);
  return config;
}

// Synchronous getter for already loaded config
export function getConfig(): AppConfig {
  if (!config) throw new Error("Config not loaded yet. Call loadConfig() first.");
  return config;
}
