export type Address = { _id: string; label: string; name: string; phone: string; address: string; city: string; district: string; isDefault: boolean };
export type Profile = {
  email: string; firstName: string; lastName: string; role: string; phone: string; image?: string; isEmailVerified: boolean; addresses: Address[];
  hasPassword: boolean; googleLinked: boolean; mfaEnabled: boolean; permissions?: string[]; location?: string; mfaSetupRequired?: boolean;
};

export const userOf = (profile: Profile) => ({ name: `${profile.firstName} ${profile.lastName}`.trim(), email: profile.email, role: profile.role, image: profile.image, phone: profile.phone, permissions: profile.permissions, location: profile.location, mfaSetupRequired: profile.mfaSetupRequired });

// Only paths inside this site, so a crafted link cannot send people elsewhere after sign-in.
export function safeNext(value: string | null, fallback: string): string {
  return value && /^\/(?![/\\])/.test(value) && !/[\r\n\t\\]/.test(value) ? value : fallback;
}
