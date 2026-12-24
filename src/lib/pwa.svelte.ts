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

export type UpdateState = "idle" | "checking" | "current" | "updating" | "failed";

/** The app's own version. `canCheck` is false in development and without service workers. */
export const update = $state<{ state: UpdateState; canCheck: boolean }>({
  state: "idle",
  canCheck: false,
});

let registration: ServiceWorkerRegistration | undefined;
/** Set when the reader asked for the update, so it may reload under their eyes. */
let reloadAtOnce = false;

/** Installs new versions in the background and reloads only while the page is hidden. */
export function keepUpdated(): void {
  registerSW({
    immediate: true,
    onNeedReload() {
      if (document.hidden || reloadAtOnce) return location.reload();
      document.addEventListener("visibilitychange", () => location.reload(), { once: true });
    },
    onRegisteredSW(_url, registered) {
      registration = registered;
      update.canCheck = registered !== undefined;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) registered?.update().catch(() => {});
      });
    },
  });
}

/** Asks the server for a newer version. If there is one, the page reloads into it. */
export async function checkForUpdate(): Promise<void> {
  if (!registration) return;
  update.state = "checking";
  try {
    await registration.update();
  } catch {
    update.state = "failed";
    return;
  }
  const isNewer = registration.installing !== null || registration.waiting !== null;
  reloadAtOnce = isNewer;
  update.state = isNewer ? "updating" : "current";
}
