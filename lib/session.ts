import axios from "axios";
import { apiUrl } from "./api";
import { saveAuthState } from "./auth";

export type Address = { _id: string; label: string; name: string; phone: string; address: string; city: string; district: string; isDefault: boolean };
export type Profile = { email: string; firstName: string; lastName: string; role: string; phone: string; image?: string; isEmailVerified: boolean; addresses: Address[] };

export const userOf = (profile: Profile) => ({ name: `${profile.firstName} ${profile.lastName}`.trim(), email: profile.email, role: profile.role, image: profile.image, phone: profile.phone });

// Loads the profile before saving, so the page never shows a half signed-in state.
export async function startSession(token: string): Promise<Profile> {
  const { data } = await axios.get<Profile>(apiUrl("/api/users/profile"), { headers: { Authorization: `Bearer ${token}` } });
  saveAuthState(token, userOf(data));
  return data;
}

// Only paths inside this site, so a crafted link cannot send people elsewhere after sign-in.
export function safeNext(value: string | null, fallback: string): string {
  return value && /^\/(?![/\\])/.test(value) && !/[\r\n\t\\]/.test(value) ? value : fallback;
}
