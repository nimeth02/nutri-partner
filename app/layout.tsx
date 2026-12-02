import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { AuthProvider } from "@/components/auth-store";
import { FoodProvider } from "@/components/food-store";
import { ProfileProvider } from "@/components/profile-store";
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

export const metadata: Metadata = {
  title: "Nutri Partner",
  description: "Track meals, calories and macros.",
};

export const viewport: Viewport = {
  themeColor: "#2fbf71",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${baloo.variable} ${nunito.variable}`}>
      <body className="flex min-h-dvh flex-col pb-20 font-sans md:pb-0">
        <AuthProvider>
          <SiteHeader />
          <ProfileProvider>
            <FoodProvider>{children}</FoodProvider>
          </ProfileProvider>
          <MobileTabBar />
        </AuthProvider>
      </body>
    </html>
  );
}
