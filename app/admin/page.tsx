// app/admin/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

import Header from "@/app/components/Header";
import SidebarAdmin from "@/app/components/SidebarAdmin";

import AdminDashboardOverview from "@/app/components/AdminDashboardOverview";
import TabVerifikasiAkun from "@/app/components/TabVerifikasiAkun";
import TabDataAlumni from "@/app/components/TabDataAlumni";
import TabKampanye from "@/app/components/TabKampanye";
import TabMonitoringRespon from "@/app/components/TabMonitoringRespon";
import TabPengelolaanData from "@/app/components/TabPengelolaanData";


type AdminTab =
  | "overview"
  | "akun"
  | "alumni"
  | "kampanye"
  | "monitoring"
  | "pengelolaan"
  | "laporan";

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErrorMsg("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (error || !profile) {
        setErrorMsg("Gagal memuat profil admin.");
        setLoading(false);
        return;
      }

      if (profile.role !== "admin" && profile.role !== "admin_prodi") {
        router.replace("/dashboard_prodi");
        return;
      }

      setLoading(false);
    })();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <p>Memuat dashboard admin...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* 👉 Sidebar khusus admin */}
      <SidebarAdmin
        activeTab={activeTab}
        onChangeTab={(tab) => setActiveTab(tab)}
        onLogout={handleLogout}
      />

      {/* Konten utama */}
      <div className="flex-1 flex flex-col">
        <Header />

        <main className="max-w-6xl mx-auto py-6 px-4 flex-1 w-full">
          {errorMsg && (
            <p className="mb-4 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
              {errorMsg}
            </p>
          )}

          {activeTab === "overview" && (
            <AdminDashboardOverview
              onChangeTab={(tab) => setActiveTab(tab as AdminTab)}
            />
          )}
          {activeTab === "akun" && <TabVerifikasiAkun />}
          {activeTab === "alumni" && <TabDataAlumni />}
          {activeTab === "kampanye" && <TabKampanye />}
          {activeTab === "monitoring" && <TabMonitoringRespon />}
          {activeTab === "pengelolaan" && <TabPengelolaanData />}
  
        </main>
      </div>
    </div>
  );
}
