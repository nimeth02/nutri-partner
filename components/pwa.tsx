"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share } from "lucide-react";

/** Chrome's install event. It is not in the TypeScript DOM types. */
type InstallEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// The browser sends the install event once, soon after the first page loads.
// It is caught here, outside any component, and kept until a button needs it.
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();

function setInstallEvent(next: InstallEvent | null) {
  installEvent = next;
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  // The event is not cancelled, so the browser's own install offer still shows.
  window.addEventListener("beforeinstallprompt", (event) =>
    setInstallEvent(event as InstallEvent),
  );
  window.addEventListener("appinstalled", () => setInstallEvent(null));
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Registers public/sw.js, which keeps the app's static files on the phone and
 * shows an offline page. Renders nothing.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // A worker left by a production build would serve old files in dev.
      navigator.serviceWorker
        .getRegistrations()
        .then((list) => list.forEach((registration) => registration.unregister()));
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      // The app works without the worker, so a failure here is not shown.
      .catch(() => {});
  }, []);

  return null;
}

type Device = "checking" | "installed" | "iphone" | "touch" | "desktop";

/**
 * Card that helps the user install the app. Shows an install button where the
 * browser allows one, and the steps to follow where it does not (iPhone and
 * iPad). Shows nothing when the app is already installed and open.
 */
export function InstallApp() {
  const event = useSyncExternalStore(
    subscribe,
    () => installEvent,
    () => null,
  );
  // Read after the first render, so the server and browser output match.
  const [device, setDevice] = useState<Device>("checking");

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS reports an installed app through this property instead.
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // An iPad says it is a Mac, but a Mac has no touch screen.
    const apple =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    setDevice(
      standalone ? "installed" : apple ? "iphone" : touch ? "touch" : "desktop",
    );
  }, []);

  async function install() {
    if (!event) return;
    await event.prompt();
    await event.userChoice;
    // The event works once. The browser sends a new one if it offers again.
    setInstallEvent(null);
  }

  if (device === "checking" || device === "installed") return null;
  // A desktop browser with no install event cannot install the app.
  if (device === "desktop" && !event) return null;

  return (
    <section aria-labelledby="install-title" className="card mt-8 max-w-md p-4">
      <h2
        id="install-title"
        className="font-display text-xl font-extrabold text-heading"
      >
        Install the app
      </h2>

      {event ? (
        <>
          <p className="mt-1 text-sm text-body">
            {device === "desktop"
              ? "Install Nutri Partner on this computer. It opens in its own window, like any other app."
              : "Add Nutri Partner to your home screen. It opens full screen, like any other app."}
          </p>
          <button
            type="button"
            onClick={install}
            className="squish mb-1 mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-green px-5 font-extrabold text-on-fill"
          >
            <Download className="h-5 w-5" strokeWidth={3} />
            Install app
          </button>
        </>
      ) : device === "iphone" ? (
        <p className="mt-1 text-sm text-body">
          Tap the Share button{" "}
          <Share
            aria-hidden="true"
            className="inline h-4 w-4 align-text-bottom text-heading"
            strokeWidth={2.5}
          />{" "}
          in your browser, then choose{" "}
          <b className="text-heading">Add to Home Screen</b>.
        </p>
      ) : (
        <p className="mt-1 text-sm text-body">
          Open your browser menu and choose{" "}
          <b className="text-heading">Install app</b> or{" "}
          <b className="text-heading">Add to Home screen</b>.
        </p>
      )}
    </section>
  );
}
