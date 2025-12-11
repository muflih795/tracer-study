"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import Sidebar from "@/app/components/Sidebar";
import DashboardProdiClient from "@/app/components/DashboardProdiClient";
import { supabase } from "@/lib/supabaseClient";

export default function DashboardProdiPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [namaProdi, setNamaProdi] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      const { data: userData, error } = await supabase.auth.getUser();

      if (error || !userData.user) {
        router.replace("/login");
        return;
      }

      const user = userData.user;

      // 1) ambil program_studi_id dari profiles
      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("program_studi_id")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Gagal load profil:", profileError);
        setNamaProdi(null);
        setLoading(false);
        return;
      }

      if (!profile || !profile.program_studi_id) {
        // belum diset prodi di profiles
        setNamaProdi(null);
        setLoading(false);
        return;
      }

      const prodiId = profile.program_studi_id as number;

      // 2) ambil nama_program dari tabel program_studi
      const {
        data: prodi,
        error: prodiError,
      } = await supabase
        .from("program_studi")
        .select("nama_program")
        .eq("id", prodiId)
        .maybeSingle();

      if (prodiError) {
        console.error("Gagal load program_studi:", prodiError);
        setNamaProdi(null);
      } else {
        setNamaProdi(prodi?.nama_program ?? null);
      }

      setLoading(false);
    };

    loadUser();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        Memuat Dashboard Prodi...
      </div>
    );
  }

  if (!namaProdi) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-6 rounded-xl shadow text-center max-w-md">
          <p className="text-lg font-semibold text-red-600 mb-2">
            Program studi belum diset pada akun ini.
          </p>
          <p className="text-sm text-gray-600">
            Pastikan kolom <b>program_studi_id</b> di tabel <b>profiles</b>{" "}
            sudah diisi melalui halaman admin verifikasi akun, dan relasinya ke
            tabel <b>program_studi</b> sudah benar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <Header
          title={`Dashboard Prodi ${namaProdi}`}
          rightText={namaProdi}
        />

        {/* kirim nama prodi ke DashboardProdiClient */}
        <DashboardProdiClient fixedProgramStudi={namaProdi} />
      </div>
    </div>
  );
}
