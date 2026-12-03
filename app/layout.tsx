import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { AuthProvider } from "@/components/auth-store";
import { FoodProvider } from "@/components/food-store";
import { ProfileProvider } from "@/components/profile-store";
import { ServiceWorker } from "@/components/pwa";
import { MobileTabBar, SiteHeader } from "@/components/site-nav";
import "./globals.css";

const baloo = Baloo_2({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-baloo",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

// The manifest (app/manifest.ts) and the icons (app/icon.svg,
// app/apple-icon.png) are linked from the page head by Next.js itself.
export const metadata: Metadata = {
  title: "Nutri Partner",
  description: "Track meals, calories and macros.",
  applicationName: "Nutri Partner",
  // Lets an iPhone open the installed app full screen, without Safari's bars.
  appleWebApp: {
    capable: true,
    title: "Nutri Partner",
    statusBarStyle: "default",
  },
  // Stops phones turning numbers such as "2,100" into phone links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // The page reaches the screen edges. globals.css and the tab bar add the
  // padding that keeps content clear of a notch or the home bar.
  viewportFit: "cover",
  // The canvas colours from globals.css, so the phone's status bar matches.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8f7" },
    { media: "(prefers-color-scheme: dark)", color: "#111716" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${baloo.variable} ${nunito.variable}`}>
      {/* Bottom padding leaves room for the phone tab bar. */}
      <body className="flex min-h-dvh flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] font-sans md:pb-0">
        <AuthProvider>
          <SiteHeader />
          <ProfileProvider>
            <FoodProvider>{children}</FoodProvider>
          </ProfileProvider>
          <MobileTabBar />
        </AuthProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
