"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { FcGoogle } from "react-icons/fc";
import { getFirebaseAuth } from "@/src/lib/firebase";

export default function GoogleSignInButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignIn() {
    setError("");
    setLoading(true);
    try {
      const credential = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
      const idToken = await credential.user.getIdToken();
      const response = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Google sign-in failed.");
      router.push("/today");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={loading}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3.5 font-semibold text-[#334155] transition-colors hover:bg-[#F8FAFC] disabled:cursor-wait disabled:opacity-60"
        onClick={handleGoogleSignIn}
      >
        <FcGoogle className="h-5 w-5" aria-hidden="true" />
        {loading ? "Connecting to Google…" : "Continue with Google"}
      </button>
      {error && <p role="alert" className="mt-3 text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}
