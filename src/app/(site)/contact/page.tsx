import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", description: "Ask a question or report a problem." };
export default function Page() {
  return <article className="prose"><h1>Write to us</h1><p>Ask a question, report a problem, or send a link to your department&apos;s field allocation policy.</p><ContactForm /></article>;
}
