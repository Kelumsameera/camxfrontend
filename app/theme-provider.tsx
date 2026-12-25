"use client";

import { createContext, Suspense, useContext, useEffect, useState } from "react";
import { Toaster } from "react-hot-toast";
import type { Tags } from "@/lib/analytics";
import BagSync from "./components/BagSync";
import ConsentBanner from "./components/ConsentBanner";
import SessionGuard from "./components/SessionGuard";

const ThemeContext = createContext<{
  theme: string;
  setTheme: (theme: string) => void;
}>({ theme: "light", setTheme: () => {} });

// Safe client-side state initializer block avoids inline synchronous setState inside effects
const getInitialTheme = (): string => {
  if (typeof window === "undefined") return "light";
  try {
    return localStorage.getItem("theme") || "light";
  } catch (e) {
    console.error("Theme local storage lookup exception:", e);
    return "light";
  }
};

export function Providers({ children, tags }: { children: React.ReactNode; tags: Tags }) {
  // Initialize state directly from the helper to avoid cascading hook renders
  const [theme, setThemeState] = useState<string>(getInitialTheme);

  // Synchronize layout document classes safely with the active theme context on mount
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const setTheme = (newTheme: string) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem("theme", newTheme);
    } catch (e) {
      console.error("Failed to commit theme to localStorage:", e);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
      <SessionGuard />
      <BagSync />
      <Suspense><ConsentBanner tags={tags} /></Suspense>
      <Toaster position="top-right" containerClassName="print:hidden" containerStyle={{ top: 88 }} toastOptions={{ duration: 4000 }} />
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
