"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event !== "SIGNED_IN" || !session) return;

      try {
        const user = session.user;

        // 1) pastikan profile ada (sekali query pakai upsert)
        const { error: upsertError } = await supabase
          .from("profiles")
          .upsert(
            {
              id: user.id,
              nama_lengkap: user.email,
              // kalau sudah ada, kolom lain tidak diubah
            },
            { onConflict: "id" }
          );

        if (upsertError) {
          console.error("Gagal upsert profile:", upsertError.message);
        }

        // 2) ambil role (dan bisa sekalian sudah_diverifikasi kalau mau)
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role, sudah_diverifikasi, program_studi_id")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          console.error("Gagal ambil profile:", profileError.message);
        }

        const role = (profile?.role as string) || "alumni";

        // 3) redirect sesuai role
        if (role === "admin") {
          router.replace("/admin");
        } else if (role === "admin_prodi") {
          router.replace("/dashboard_prodi");
        } else {
          router.replace("/dashboard_prodi"); // atau /dashboard_alumni
        }
      } catch (err) {
        console.error("Error di onAuthStateChange:", err);
        // fallback: kalau sesuatu error, jangan biarkan user nyangkut di spinner
        router.replace("/dashboard_prodi");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <Auth
        supabaseClient={supabase}
        appearance={{ theme: ThemeSupa }}
        providers={[]}
      />
    </div>
  );
}
