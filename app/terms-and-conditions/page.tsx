import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "../components/InfoPage";

export const metadata: Metadata = { title: "Terms and conditions", description: "The terms that apply to CAMX.lk products, services and website.", alternates: { canonical: "/terms-and-conditions" } };

export default function TermsPage() {
  return <InfoPage title="Terms and conditions" updated="June 2026" intro="Please read these terms before using CAMX.lk services, products and website." sections={[
    { title: "Acceptance of terms", text: "By accessing or using CAMX.lk services, you agree to comply with and be bound by these Terms & Conditions. If you do not agree with any part of these terms, please refrain from using our services." },
    { title: "Services and installations", text: "CAMX.lk provides CCTV surveillance systems, smart security solutions, maintenance services, and related technical support.", items: ["Installation schedules are subject to availability.", "Customers must provide safe access to installation locations.", "Delays caused by external conditions may affect delivery timelines.", "Unauthorized modifications to installed systems may void service warranties."] },
    { title: "Payments and billing", items: ["Payments must be completed according to agreed quotations or invoices.", "Deposits may be required before installations or custom orders.", "Late payments may result in temporary suspension of services.", "Prices and service charges are subject to change without prior notice."] },
    { title: "Privacy and security", text: <>CAMX.lk respects customer privacy and applies security measures to protect user data. See our <Link href="/privacy-policy" className="link">privacy policy</Link>.</> },
    { title: "Limitation of liability", text: "CAMX.lk shall not be held responsible for damages, losses, or interruptions caused by:", items: ["Internet or electricity failures", "Unauthorized third-party access", "Natural disasters or external incidents", "Improper handling of equipment by customers"] },
    { title: "Changes to terms", text: "CAMX.lk reserves the right to update or modify these Terms & Conditions at any time without prior notice. Continued use of our services after changes indicates acceptance of the updated terms." },
  ]} />;
}
