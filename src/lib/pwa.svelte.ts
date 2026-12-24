import { registerSW } from "virtual:pwa-register";

/** The browser's offer to install the app. Safari never makes one. */
export const install = $state<{ offer: BeforeInstallPromptEvent | null }>({ offer: null });

export function watchForInstall(): void {
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    install.offer = event;
  });
}

/** An offer works once. If the reader declines, the browser may make a new one. */
export function takeOffer(): void {
  void install.offer?.prompt();
  install.offer = null;
}

/** Installs new versions in the background and reloads only while the page is hidden. */
export function keepUpdated(): void {
  registerSW({
    immediate: true,
    onNeedReload() {
      if (document.hidden) return location.reload();
      document.addEventListener("visibilitychange", () => location.reload(), { once: true });
    },
    onRegisteredSW(_url, registration) {
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) registration?.update().catch(() => {});
      });
    },
  });
}
