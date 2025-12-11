// app/components/SidebarAdmin.tsx
"use client";

import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type AdminTab =
  | "overview"
  | "akun"
  | "alumni"
  | "kampanye"
  | "monitoring"
  | "pengelolaan";

type Props = {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
};

const NAV_ITEMS: { key: AdminTab; label: string }[] = [
  { key: "overview", label: "Ringkasan Proses" },
  { key: "akun", label: "Verifikasi Akun" },
  { key: "alumni", label: "Data Alumni" },
  { key: "kampanye", label: "Kampanye & Reminder" },
  { key: "monitoring", label: "Monitoring Respon" },
  { key: "pengelolaan", label: "Pengelolaan Data" },
 
];

export default function SidebarAdmin({ activeTab, onChangeTab }: Props) {
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/"); // balik ke app/page.tsx
  };

  return (
    <aside className="w-64 bg-blue-900 text-white flex flex-col p-5 h-screen sticky top-0">
      {/* Judul sama gaya dengan Sidebar prodi */}
      <h2 className="text-xl font-bold mb-6">Dashboard Admin</h2>

      {/* Menu (pakai tab, tapi gaya mirip Link di Sidebar prodi) */}
      <nav className="flex flex-col gap-3">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onChangeTab(item.key)}
              className={`text-left w-full p-2 rounded transition ${
                isActive
                  ? "bg-blue-700 font-semibold"
                  : "hover:bg-blue-700"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* spacer supaya tombol logout di bawah */}
      <div className="flex-1" />

      {/* Logout mirip Sidebar prodi */}
      <button
        onClick={handleLogout}
        className="bg-red-600 hover:bg-red-700 text-white p-2 rounded mt-4 text-center"
      >
        Logout
      </button>
    </aside>
  );
}
