"use client";

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";

export type SignInResult = { mfaRequired?: boolean; user?: import("@/lib/session").Profile };
type Props = { path?: string; divider?: boolean; onDone: (result: SignInResult) => void | Promise<void>; onError: (message: string) => void };

// Google's own button. It returns an ID token that our server verifies; nothing here is trusted.
export default function GoogleButton({ path = "/api/users/google-login", divider = true, onDone, onError }: Props) {
  const [setup, setSetup] = useState<{ clientId: string; nonce: string } | null>(null);
  const [blocked, setBlocked] = useState(false);
  // Each token is accepted once, so every attempt needs a new nonce.
  const prepare = useCallback(async () => {
    try { const { data } = await axios.get(apiUrl("/api/users/google/nonce")); setSetup(data.enabled ? { clientId: data.clientId, nonce: data.nonce } : null); }
    catch { setSetup(null); }
  }, []);
  useEffect(() => { queueMicrotask(prepare); }, [prepare]);
  if (!setup) return null;

  return (
    <>
      {divider && <div className="my-5 flex items-center gap-3 text-sm text-subtle before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</div>}
      {blocked ? <p role="status" className="text-sm text-subtle">Google sign-in could not load. Check that your browser or an extension is not blocking accounts.google.com, or sign in with your email.</p> : (
        <GoogleOAuthProvider clientId={setup.clientId} onScriptLoadError={() => setBlocked(true)}>
          <div className="flex min-h-11 justify-center">
            <GoogleLogin key={setup.nonce} nonce={setup.nonce} text="continue_with" size="large" width="300" use_fedcm_for_button
              onSuccess={async ({ credential }) => {
                try { const { data } = await axios.post<SignInResult>(apiUrl(path), { credential }); await onDone(data); }
                catch (error) { onError(errorMessage(error, "Google sign-in failed. Please try again.")); }
                finally { void prepare(); }
              }}
              onError={() => { onError("Google sign-in was not completed. If the window did not open, allow pop-ups for this site and try again."); void prepare(); }} />
          </div>
        </GoogleOAuthProvider>
      )}
    </>
  );
}
