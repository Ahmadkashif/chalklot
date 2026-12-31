import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";
import "./site.css";
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <a href="#main" className="skip">Skip to content</a>
      <header className="site-head">
        <Link href="/" className="logo"><img src="/logo-white.svg" alt="Chalklot, home" width="173" height="35" /></Link>
        <Menu><nav aria-label="Main"><Link href="/how-it-works">How it works</Link><Link href="/method">Rules and tests</Link><Link href="/pricing">Pricing</Link><Link href="/help">Help</Link><Link href="/sign-in">Sign in</Link></nav></Menu>
      </header>
      <main id="main">{children}</main>
      <footer className="site-foot">
        <img src="/logo-white.svg" alt="Chalklot" width="173" height="35" />
        <p>Chalklot follows your policy and shows its work. Your department decides who gets a field.</p>
        <nav aria-label="More"><Link href="/method">Rules and tests</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
      </footer>
    </div>
  );
}
