// app/components/AdminDashboardOverview.tsx
"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabaseClient";

type KPIs = {
  totalAlumni: number;
  totalRespon: number;
  responseRate: number;
};

type Props = {
  onChangeTab?: (tabKey: string) => void;
};

export default function AdminDashboardOverview({ onChangeTab }: Props) {
  const [loading, setLoading] = useState(true);
  const [kpi, setKpi] = useState<KPIs>({
    totalAlumni: 0,
    totalRespon: 0,
    responseRate: 0,
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { count: totalAlumni } = await supabase
        .from("alumni")
        .select("*", { count: "exact", head: true });

      const { count: totalRespon } = await supabase
        .from("tracer_study")
        .select("*", { count: "exact", head: true });

      const ta = totalAlumni ?? 0;
      const tr = totalRespon ?? 0;
      const rate = ta > 0 ? Math.round((tr / ta) * 100) : 0;

      setKpi({ totalAlumni: ta, totalRespon: tr, responseRate: rate });
      setLoading(false);
    };

    load();
  }, []);

  const steps = useMemo(
    () => [
      {
        key: "akun",
        title: "1. Verifikasi Akun & Role Prodi",
        desc: "Admin pusat mengelola akun, role (admin / admin_prodi / alumni), dan program studi.",
        action: "Kelola akun & role",
      },
      {
        key: "alumni",
        title: "2. Data Alumni (Master Data)",
        desc: "Input / import data alumni per angkatan sebagai target tracer study.",
        action: "Kelola data alumni",
      },
      {
        key: "kampanye",
        title: "3. Kampanye & Reminder",
        desc: "Kirim undangan tracer via email / WA blast, atur batch, dan jadwal reminder.",
        action: "Atur kampanye tracer",
      },
      {
        key: "monitoring",
        title: "4. Monitoring Respon",
        desc: "Pantau progres respon per prodi / angkatan dan daftar alumni yang belum mengisi.",
        action: "Lihat monitoring respon",
      },
      {
        key: "pengelolaan",
        title: "5. Pengelolaan & Pembersihan Data",
        desc: "Review jawaban, bersihkan data ganda, dan lengkapi informasi pekerjaan.",
        action: "Kelola & bersihkan data",
      },
      {
        key: "laporan",
        title: "6. Laporan Akhir & OLAP",
        desc: "Generate laporan tracer per prodi, kebutuhan akreditasi, dan dashboard OLAP.",
        action: "Buka laporan & OLAP",
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">
          Ringkasan Proses Tracer Study
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Alur dari verifikasi akun sampai laporan akhir. Gunakan kartu di bawah
          untuk melompat ke tahap tertentu.
        </p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs font-medium text-slate-500">
            Total Alumni Terdata
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {loading ? "…" : kpi.totalAlumni.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Di tabel <code>alumni</code> untuk semua prodi.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs font-medium text-slate-500">
            Respon Tracer Study
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {loading ? "…" : kpi.totalRespon.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Jumlah isian di tabel <code>tracer_study</code>.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs font-medium text-slate-500">
            Response Rate (kasar)
          </p>
          <p className="mt-2 text-2xl font-semibold text-emerald-600">
            {loading ? "…" : `${kpi.responseRate}%`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dibandingkan total alumni terdata.
          </p>
        </div>
      </div>

      {/* STEP CARDS */}
      <div className="bg-white rounded-2xl shadow p-4">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Tahapan Bisnis Proses
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {steps.map((step, idx) => (
            <div
              key={step.key}
              className="border rounded-xl p-4 flex flex-col justify-between bg-slate-50/70"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-semibold">
                  {idx + 1}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {step.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    {step.desc}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex justify-between items-center">
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-700 border border-amber-100">
                  • Menunggu aksi admin
                </span>

                <button
                  onClick={() => onChangeTab?.(step.key)}
                  className="ml-3 inline-flex items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {step.action}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
