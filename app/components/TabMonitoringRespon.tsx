"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

// ----------------------------------------
// Tipe data
// ----------------------------------------
type AlumniRow = {
  nim: string;
  nama_lengkap: string;
  email: string | null;
  program_studi: string;
  tahun_lulus: number | null;
  submission_date: string | null;
};

type TracerRow = {
  nim: string;
  kampanye_id: string | null;
};

type KampanyeRow = {
  id: string;
  nama_kampanye: string;
};

type RekapPerProdiTahun = {
  programStudi: string;
  tahunLulus: number | null;
  totalAlumni: number;
  sudahRespon: number;
};

type ChartDailyPoint = {
  tanggal: string; // YYYY-MM-DD
  jumlah: number;
};

// ----------------------------------------
// Komponen utama
// ----------------------------------------
export default function TabMonitoringRespon() {
  // Filter
  const [filterProdi, setFilterProdi] = useState<string>("ALL");
  const [filterTahun, setFilterTahun] = useState<string>("ALL");
  const [filterKampanye, setFilterKampanye] = useState<string>("ALL");

  // Opsi dropdown
  const [prodiOptions, setProdiOptions] = useState<string[]>([]);
  const [tahunOptions, setTahunOptions] = useState<number[]>([]);
  const [kampanyeOptions, setKampanyeOptions] = useState<KampanyeRow[]>([]);

  // State data monitoring
  const [totalAlumni, setTotalAlumni] = useState<number>(0);
  const [totalRespon, setTotalRespon] = useState<number>(0);
  const [rekapPerProdiTahun, setRekapPerProdiTahun] = useState<
    RekapPerProdiTahun[]
  >([]);
  const [alumniBelumMengisi, setAlumniBelumMengisi] = useState<AlumniRow[]>([]);
  const [chartDaily, setChartDaily] = useState<ChartDailyPoint[]>([]);

  // UI state
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // --------------------------------------------------
  // Load MASTER option (Prodi, Tahun, Kampanye) sekali
  // --------------------------------------------------
  const loadMasterOptions = useCallback(async () => {
    // Ambil semua prodi & tahun lulus dari alumni
    const { data: alumniOpt, error: optErr } = await supabase
      .from("alumni")
      .select("program_studi, tahun_lulus");

    if (!optErr && alumniOpt) {
      const prodiSet = new Set<string>();
      const tahunSet = new Set<number>();

      alumniOpt.forEach((row: any) => {
        if (row.program_studi) prodiSet.add(row.program_studi);
        if (row.tahun_lulus) tahunSet.add(row.tahun_lulus);
      });

      setProdiOptions(Array.from(prodiSet).sort());
      setTahunOptions(Array.from(tahunSet).sort((a, b) => a - b));
    }

    // Ambil kampanye tracer untuk dropdown "Semua Kampanye"
    const { data: kampanyeData, error: kampanyeErr } = await supabase
      .from("kampanye_tracer")
      .select("id, nama_kampanye")
      .order("created_at", { ascending: false });

    if (!kampanyeErr && kampanyeData) {
      setKampanyeOptions(kampanyeData as KampanyeRow[]);
    }
  }, []);

  // --------------------------------------------------
  // Load data monitoring sesuai filter
  // --------------------------------------------------
  const loadMonitoring = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      // 1. Ambil alumni sesuai filter prodi & tahun
      let alumniQuery = supabase
        .from("alumni")
        .select(
          "nim, nama_lengkap, email, program_studi, tahun_lulus, submission_date"
        );

      if (filterProdi !== "ALL") {
        alumniQuery = alumniQuery.eq("program_studi", filterProdi);
      }
      if (filterTahun !== "ALL") {
        alumniQuery = alumniQuery.eq("tahun_lulus", Number(filterTahun));
      }

      const { data: alumniData, error: alumniErr } = await alumniQuery;

      if (alumniErr) {
        console.error("Error load alumni monitoring:", alumniErr);
        setErrorMsg("Gagal memuat data alumni: " + alumniErr.message);
        setLoading(false);
        return;
      }

      const alumniRows = (alumniData ?? []) as AlumniRow[];

      // 2. Ambil tracer_study (filter kampanye jika ada)
      let tracerQuery = supabase
        .from("tracer_study")
        .select("nim, kampanye_id");

      if (filterKampanye !== "ALL") {
        tracerQuery = tracerQuery.eq("kampanye_id", filterKampanye);
      }

      const { data: tracerData, error: tracerErr } = await tracerQuery;

      if (tracerErr) {
        console.error("Error load tracer_study:", tracerErr);
        setErrorMsg("Gagal memuat data tracer_study: " + tracerErr.message);
        setLoading(false);
        return;
      }

      const tracerRows = (tracerData ?? []) as TracerRow[];

      // 3. Hitung set alumni yang sudah respon (berdasarkan nim)
      const tracerSet = new Set<string>();
      tracerRows.forEach((row) => {
        if (row.nim) tracerSet.add(row.nim);
      });

      // 4. Hitung total & respon
      const totalAlm = alumniRows.length;
      const totalRsp = alumniRows.filter((a) => tracerSet.has(a.nim)).length;

      setTotalAlumni(totalAlm);
      setTotalRespon(totalRsp);

      // 5. Rekap per Program Studi & Tahun Lulus
      const rekapMap = new Map<string, RekapPerProdiTahun>();

      alumniRows.forEach((row) => {
        const key = `${row.program_studi}|||${row.tahun_lulus ?? ""}`;
        if (!rekapMap.has(key)) {
          rekapMap.set(key, {
            programStudi: row.program_studi,
            tahunLulus: row.tahun_lulus,
            totalAlumni: 0,
            sudahRespon: 0,
          });
        }

        const rekap = rekapMap.get(key)!;
        rekap.totalAlumni += 1;
        if (tracerSet.has(row.nim)) {
          rekap.sudahRespon += 1;
        }
      });

      const rekapArray = Array.from(rekapMap.values()).sort((a, b) => {
        if (a.programStudi === b.programStudi) {
          return (a.tahunLulus ?? 0) - (b.tahunLulus ?? 0);
        }
        return a.programStudi.localeCompare(b.programStudi);
      });

      setRekapPerProdiTahun(rekapArray);

      // 6. Alumni yang belum mengisi
      const belum = alumniRows.filter((a) => !tracerSet.has(a.nim));
      setAlumniBelumMengisi(belum);

      // 7. Grafik respon per hari (pakai submission_date alumni yang sudah respon)
      const chartMap = new Map<string, number>();

      alumniRows.forEach((row) => {
        if (!tracerSet.has(row.nim)) return;
        if (!row.submission_date) return;

        const d = new Date(row.submission_date);
        const key = d.toISOString().slice(0, 10); // YYYY-MM-DD

        chartMap.set(key, (chartMap.get(key) ?? 0) + 1);
      });

      const chartPoints: ChartDailyPoint[] = Array.from(chartMap.entries())
        .map(([tanggal, jumlah]) => ({ tanggal, jumlah }))
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

      setChartDaily(chartPoints);
    } catch (err: any) {
      console.error("Unexpected error monitoring:", err);
      setErrorMsg(
        "Terjadi kesalahan saat memuat monitoring: " +
          (err?.message ?? "Unknown error")
      );
    } finally {
      setLoading(false);
    }
  }, [filterProdi, filterTahun, filterKampanye]);

  // Persentase respon
  const persenRespon = useMemo(() => {
    if (totalAlumni === 0) return 0;
    return Math.round((totalRespon / totalAlumni) * 100);
  }, [totalAlumni, totalRespon]);

  const chartTotalRespon = useMemo(
    () => chartDaily.reduce((sum, p) => sum + p.jumlah, 0),
    [chartDaily]
  );

  const chartLabelRange = useMemo(() => {
    if (chartDaily.length === 0) return "Belum ada respon pada filter ini.";
    const first = chartDaily[0].tanggal;
    const last = chartDaily[chartDaily.length - 1].tanggal;
    if (first === last) return `Respon pada ${first}`;
    return `Rentang respon: ${first} s.d. ${last}`;
  }, [chartDaily]);

  // Load sekali untuk master options
  useEffect(() => {
    loadMasterOptions();
  }, [loadMasterOptions]);

  // Load data monitoring setiap filter berubah
  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  // Handler tombol refresh
  const handleRefresh = () => {
    loadMonitoring();
  };

  // ----------------------------------------
  // RENDER
  // ----------------------------------------
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Monitoring Respon Tracer Study
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pantau progres respon tracer per program studi, angkatan, dan
            kampanye. Data diambil dari tabel{" "}
            <span className="font-semibold">alumni</span> dan{" "}
            <span className="font-semibold">tracer_study</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex items-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 active:scale-[0.98]"
        >
          Refresh Data
        </button>
      </header>

      {/* ERROR BANNER */}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* FILTER BAR */}
      <section className="bg-white rounded-2xl shadow p-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Filter</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Prodi */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Program Studi
            </label>
            <select
              value={filterProdi}
              onChange={(e) => setFilterProdi(e.target.value)}
              className="
                w-full rounded-xl border px-3 py-2 text-sm shadow-sm
                bg-white text-slate-900
                !bg-white !text-slate-900 !border-slate-300
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
              "
            >
              <option value="ALL">Semua Prodi</option>
              {prodiOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Tahun lulus */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tahun Lulus
            </label>
            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="
                w-full rounded-xl border px-3 py-2 text-sm shadow-sm
                bg-white text-slate-900
                !bg-white !text-slate-900 !border-slate-300
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
              "
            >
              <option value="ALL">Semua Tahun</option>
              {tahunOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Kampanye */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Kampanye
            </label>
            <select
              value={filterKampanye}
              onChange={(e) => setFilterKampanye(e.target.value)}
              className="
                w-full rounded-xl border px-3 py-2 text-sm shadow-sm
                bg-white text-slate-900
                !bg-white !text-slate-900 !border-slate-300
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
              "
            >
              <option value="ALL">Semua Kampanye</option>
              {kampanyeOptions.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama_kampanye}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* STAT CARDS */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* TOTAL ALUMNI */}
        <div className="bg-white rounded-2xl shadow px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-600">
            TOTAL ALUMNI
          </h3>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "…" : totalAlumni}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Di tabel <span className="font-semibold">alumni</span> sesuai
            filter.
          </p>
        </div>

        {/* SUDAH RESPON */}
        <div className="bg-white rounded-2xl shadow px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-600">
            SUDAH RESPON
          </h3>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "…" : totalRespon}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Jumlah baris di tabel{" "}
            <span className="font-semibold">tracer_study</span> sesuai filter.
          </p>
        </div>

        {/* PERSENTASE */}
        <div className="bg-white rounded-2xl shadow px-4 py-3">
          <h3 className="text-xs font-semibold text-slate-600">
            PERSENTASE RESPON
          </h3>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {loading ? "…" : `${persenRespon}%`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dari {totalAlumni} alumni pada filter aktif.
          </p>
        </div>
      </section>

      {/* GRAFIK RESPON PER HARI (placeholder) */}
      <section className="bg-white rounded-2xl shadow p-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-2">
          Grafik Respon per Hari
        </h2>
        <p className="text-xs text-slate-600 mb-3">{chartLabelRange}</p>

        <div className="w-full rounded-full bg-slate-100 h-3 overflow-hidden">
          <div
            className="h-3 rounded-full bg-blue-500 transition-all"
            style={{
              width:
                totalAlumni > 0
                  ? `${Math.min(
                      100,
                      Math.max(5, (totalRespon / totalAlumni) * 100)
                    )}%`
                  : "0%",
            }}
          />
        </div>

        <div className="mt-2 text-xs text-slate-600 flex items-center justify-between">
          <span>
            Total respon (pada filter ini):{" "}
            <span className="font-semibold">{chartTotalRespon}</span>
          </span>
          <span>{chartDaily.length} hari / titik data</span>
        </div>
      </section>

      {/* REKAP PRODI/TAHUN */}
      <section className="bg-white rounded-2xl shadow p-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Persentase Respon per Program Studi &amp; Tahun Lulus
        </h2>

        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  Program Studi
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  Tahun Lulus
                </th>
                <th className="px-4 py-2 text-right text-xs font-semibold text-slate-900 border-b">
                  Total Alumni
                </th>
                <th className="px-4 py-2 text-right text-xs font-semibold text-slate-900 border-b">
                  Sudah Respon
                </th>
                <th className="px-4 py-2 text-right text-xs font-semibold text-slate-900 border-b">
                  Persentase
                </th>
              </tr>
            </thead>

            <tbody>
              {rekapPerProdiTahun.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-4 text-center text-xs text-slate-500"
                  >
                    Tidak ada data pada filter ini.
                  </td>
                </tr>
              ) : (
                rekapPerProdiTahun.map((row, idx) => {
                  const pct =
                    row.totalAlumni === 0
                      ? 0
                      : Math.round(
                          (row.sudahRespon / row.totalAlumni) * 100
                        );

                  return (
                    <tr
                      key={`${row.programStudi}-${row.tahunLulus}-${idx}`}
                      className={
                        idx % 2 === 1
                          ? "bg-slate-50 border-b"
                          : "bg-white border-b"
                      }
                    >
                      <td className="px-4 py-2 whitespace-nowrap text-slate-900 font-medium">
                        {row.programStudi}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-slate-900">
                        {row.tahunLulus ?? "-"}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-right text-slate-900 font-medium">
                        {row.totalAlumni}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-right text-slate-900">
                        {row.sudahRespon}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-right text-slate-900 font-semibold">
                        {pct}%
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ALUMNI YANG BELUM MENGISI */}
      <section className="bg-white rounded-2xl shadow p-4 mb-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Alumni yang Belum Mengisi
        </h2>

        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  NIM
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  Nama
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  Program Studi
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  Tahun Lulus
                </th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-900 border-b">
                  Email
                </th>
              </tr>
            </thead>
            <tbody>
              {alumniBelumMengisi.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-4 text-center text-xs text-slate-500"
                  >
                    0 alumni belum mengisi pada filter ini.
                  </td>
                </tr>
              ) : (
                alumniBelumMengisi.map((a, idx) => (
                  <tr
                    key={a.nim}
                    className={
                      idx % 2 === 1
                        ? "bg-slate-50 border-b"
                        : "bg-white border-b"
                    }
                  >
                    <td className="px-4 py-2 whitespace-nowrap text-slate-900">
                      {a.nim}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-900">
                      {a.nama_lengkap}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-900">
                      {a.program_studi}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-900">
                      {a.tahun_lulus ?? "-"}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-900">
                      {a.email ?? "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
