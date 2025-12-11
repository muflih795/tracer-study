// app/components/Sidebar.tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function Sidebar() {
  const router = useRouter();

  const handleLogout = async () => {
    // hapus session di Supabase
    await supabase.auth.signOut();
    // arahkan ke halaman login (app/page.tsx)
    router.push("/");
  };

  return (
    <aside className="w-64 bg-blue-900 text-white flex flex-col p-5 h-screen sticky top-0">
      <h2 className="text-xl font-bold mb-6">Dashboard Tracer Study</h2>

      <nav className="flex flex-col gap-3">
        <Link
          href="/dashboard_prodi"
          className="hover:bg-blue-700 p-2 rounded transition"
        >
          Dashboard
        </Link>

        {/* kalau nanti punya halaman khusus data alumni prodi, pakai route ini */}
        <Link
          href="/dashboard_prodi/alumni"
          className="hover:bg-blue-700 p-2 rounded transition"
        >
          Data Alumni
        </Link>

        <Link
          href="/laporan_olap"
          className="hover:bg-blue-700 p-2 rounded transition"
        >
          Laporan OLAP
        </Link>
      </nav>

      {/* spacer supaya tombol logout di bawah */}
      <div className="flex-1" />

      <button
        onClick={handleLogout}
        className="bg-red-600 hover:bg-red-700 text-white p-2 rounded mt-4 text-center"
      >
        Logout
      </button>
    </aside>
  );
}
