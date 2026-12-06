import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface AppConfig {
  API_BASE_URL: string;
  CURRENCY: string;
}

const ConfigContext = createContext<AppConfig | null>(null);

// Internal singleton for non-React access
let _config: AppConfig | null = null;

export function useConfig(): AppConfig {
  const context = useContext(ConfigContext);
  if (!context) throw new Error("useConfig must be used inside <ConfigProvider />");
  return context;
}

// Getter for non-React code
export function getConfig(): AppConfig {
  if (!_config) throw new Error("Config not loaded yet");
  return _config;
}

interface ConfigProviderProps {
  children: ReactNode;
}

export const ConfigProvider: React.FC<ConfigProviderProps> = ({ children }) => {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    fetch("/config.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load config: ${res.status}`);
        return res.json();
      })
      .then((data: AppConfig) => {
        if (mounted) {
          data = Object.freeze(data);
          setConfig(data);
          _config = data; // store in singleton
        }
      })
      .catch((err: any) => {
        console.error("Config loading error:", err);
        if (mounted) setError(err.message || "Unknown error");
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return (
      <div style={{ padding: 20 }}>
        <h2>Configuration Error</h2>
        <pre>{error}</pre>
      </div>
    );
  }

  if (!config) return null; // loading

  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>;
};
