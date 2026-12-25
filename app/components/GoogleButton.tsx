"use client";

import { useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { FcGoogle } from "react-icons/fc";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";

type Props = { onToken: (token: string) => Promise<void>; onError: (message: string) => void; disabled?: boolean };

export default function GoogleButton(props: Props) {
  // Without a client ID the Google window can only fail, so the button is not offered.
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? <Button {...props} /> : null;
}

function Button({ onToken, onError, disabled }: Props) {
  const login = useGoogleLogin({
    onSuccess: async ({ access_token }) => {
      try { const { data } = await axios.post(apiUrl("/api/users/google-login"), { token: access_token }); await onToken(data.token); }
      catch (error) { onError(errorMessage(error, "Google sign-in failed. Please try again.")); }
    },
    onError: () => onError("Google sign-in was not completed. Please try again."),
    onNonOAuthError: ({ type }) => { if (type === "popup_closed") return onError("The Google window was closed before you signed in."); onError(type === "popup_failed_to_open" ? "Your browser blocked the Google window. Allow pop-ups for this site and try again." : "Google sign-in could not start. Please try again."); },
  });
  return (
    <>
      <div className="my-5 flex items-center gap-3 text-sm text-subtle before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</div>
      <button type="button" disabled={disabled} onClick={() => { try { login(); } catch { onError("Google sign-in is still loading. Please try again in a moment."); } }} className="btn btn-outline w-full"><FcGoogle size={20} aria-hidden />Continue with Google</button>
    </>
  );
}
