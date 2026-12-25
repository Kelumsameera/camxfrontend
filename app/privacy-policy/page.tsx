import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "../components/InfoPage";

export const metadata: Metadata = { title: "Privacy policy", description: "What personal information CAMX.lk collects and how it is used.", alternates: { canonical: "/privacy-policy" } };

export default function PrivacyPolicyPage() {
  return <InfoPage title="Privacy policy" updated="June 2026" intro="How your personal information is collected, used and protected when you use our shop and security services." sections={[
    { title: "Information we collect", text: "We may collect personal and technical information when you use our website, contact our team, or purchase our products and services.", items: ["Full name and company information", "Email address and phone number", "Installation and delivery addresses, and project details", "Device usage and browsing information", "Payment and transaction information. We never see or store card numbers."] },
    { title: "How we use your information", items: ["Provide CCTV and security solutions", "Process orders and service requests", "Improve customer support", "Send updates regarding installations and maintenance", "Improve website performance and security"] },
    { title: "Cookies and browser storage", text: "Your cart, wishlist, sign-in and theme are kept in your browser so the shop works. Analytics runs only if you accept it, and never receives your name, email, phone number or address." },
    { title: "Data protection", text: "We use security measures to protect your personal information from unauthorized access, misuse, or data breaches.", items: ["Encrypted connections", "Hashed passwords", "Limited staff access to sensitive information"] },
    { title: "Third-party services", text: "We may use third-party services such as payment gateways, analytics providers, and cloud platforms. They receive only the minimum information needed to perform their service." },
    { title: "Your rights", text: <>You can update or delete your account yourself under <Link href="/account" className="link">My account</Link>. You also have the right to:</>, items: ["Request access to your personal data", "Correct inaccurate information", "Request deletion of your information", "Withdraw marketing communication consent"] },
  ]} />;
}
