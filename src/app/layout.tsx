import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./style.css";
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.appUrl),
  title: { default: `${product.name}: share out your sports fields by your own rules`, template: `%s | ${product.name}` },
  description: "For parks departments. Leagues send their requests, your allocation policy sets the shares, and each league gets its days, fields and reasons in one letter.",
  openGraph: { siteName: product.name, type: "website", images: [{ url: "/share.png", width: 1200, height: 630, alt: "A park with soccer fields and ball diamonds from above, each with the league that has it on a Monday evening" }] },
  twitter: { card: "summary_large_image" }, appleWebApp: { title: product.name }, icons: { icon: "/icon.svg", apple: "/icon-192.png" },
});
/** The public address is known when the server runs, not when it is built. */
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#17603F", width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" href="/narrow.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /><link rel="preload" href="/text.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head><body>{children}</body></html>;
}
