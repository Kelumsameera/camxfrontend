import type { Metadata } from "next";
import SignIn from "../components/SignIn";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return <SignIn mode="login" next={typeof next === "string" ? next : null} />;
}
