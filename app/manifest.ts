import type { MetadataRoute } from "next";

/**
 * Web app manifest, served at /manifest.webmanifest. It is what lets a phone
 * install the site to the home screen and open it full screen.
 * The icons are drawn from the header logo and live in public/icons.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nutri Partner",
    short_name: "Nutri Partner",
    description: "Track meals, calories and nutrients.",
    lang: "en",
    // Signed-out users are sent on to /login by proxy.ts.
    start_url: "/today",
    scope: "/",
    display: "standalone",
    // Light canvas colour from globals.css, shown while the app starts.
    background_color: "#f6f8f7",
    theme_color: "#f6f8f7",
    categories: ["health", "food", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // Shown when the home screen icon is pressed and held.
    shortcuts: [
      { name: "Today", url: "/today" },
      { name: "Meals", url: "/meals" },
      { name: "Analysis", url: "/analysis" },
    ],
  };
}
