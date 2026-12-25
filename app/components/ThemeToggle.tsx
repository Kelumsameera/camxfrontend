"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "../theme-provider";

// Only rendered in the browser, where the saved theme is known.
export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const dark = theme === "dark";
  return <button type="button" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Use light theme" : "Use dark theme"} className="icon-btn">{dark ? <Sun size={20} /> : <Moon size={20} />}</button>;
}
