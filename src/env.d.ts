/** Set from package.json by `define` in vite.config.ts. */
declare const __APP__: { name: string; version: string; build: string; repo: string };

/** Chromium only, and not in lib.dom. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent;
}
