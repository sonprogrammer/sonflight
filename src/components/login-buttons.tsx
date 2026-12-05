"use client";

import { createSupabaseBrowserClient } from "@/services/supabase/browser";

export default function LoginButtons() {
  async function signIn(provider: "google" | "kakao") {
    await createSupabaseBrowserClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={() => signIn("google")} className="min-h-12 w-full rounded-md bg-[#1d5fd1] px-5 text-lg font-semibold text-white hover:bg-[#174ea8]">구글로 로그인</button>
      <button type="button" onClick={() => signIn("kakao")} className="min-h-12 w-full rounded-md bg-[#1d5fd1] px-5 text-lg font-semibold text-white hover:bg-[#174ea8]">카카오로 로그인</button>
    </div>
  );
}
