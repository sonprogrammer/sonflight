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
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => signIn("google")} className="min-h-14 w-full rounded-full bg-white px-5 text-lg font-semibold text-ink hover:bg-paper">구글로 로그인</button>
      <button type="button" onClick={() => signIn("kakao")} className="min-h-14 w-full rounded-full bg-[#FEE500] px-5 text-lg font-semibold text-[#191919] hover:bg-[#F2D900]">카카오로 로그인</button>
    </div>
  );
}
