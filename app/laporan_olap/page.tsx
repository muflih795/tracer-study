// app/laporan_olap/page.tsx
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import OlapDashboardClient from "../components/OlapDashboardClient";

export default function LaporanOLAPPage() {
  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <OlapDashboardClient />
      </div>
    </div>
  );
}
