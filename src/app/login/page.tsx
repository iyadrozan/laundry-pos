import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "./login-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Login | Laundry POS",
  description: "Masuk ke dashboard Laundry POS",
};

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.07),_transparent_35%),linear-gradient(180deg,_rgba(255,255,255,1)_0%,_rgba(248,250,252,1)_100%)] px-6 py-16">
      <div className="absolute inset-x-0 top-0 h-56 bg-[linear-gradient(135deg,rgba(15,23,42,0.06),transparent_55%)]" />
      <div className="absolute left-1/2 top-24 h-48 w-48 -translate-x-1/2 rounded-full bg-foreground/5 blur-3xl" />
      <LoginForm />
    </main>
  );
}
