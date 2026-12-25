import type { Metadata } from "next";
import SignIn from "../components/SignIn";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return <SignIn mode="register" next={typeof next === "string" ? next : null} />;
}
