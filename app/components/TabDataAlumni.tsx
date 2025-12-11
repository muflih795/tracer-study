// app/components/TabDataAlumni.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AlumniAdmin from "./AlumniAdmin";
import EditPekerjaanModal from "./EditPekerjaanModal";
import type { DashboardAlumni } from "./DashboardProdiClient";

// Bentuk data mentah 1 baris pekerjaan hasil join
type RawPekerjaan = {
  nama_perusahaan: string | null;
  jenis_instansi: string | null;
  hubungan_bidang: string | null;
  tingkat_pendidikan_sesuai: string | null;
};

// Bentuk data mentah alumni + relasi pekerjaan
type RawAlumni = {
  nim: string;
  nama_lengkap: string;
  email: string | null;
  jenis_kelamin: string | null;
  program_studi: string;
  tahun_lulus: number | null;
  bulan_lulus: string | null;
  // Supabase kalau 1:N akan kirim array
  pekerjaan?: RawPekerjaan[] | null;
};

type SelectedYear = "ALL" | number;

export default function TabDataAlumni() {
  const [list, setList] = useState<DashboardAlumni[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [editingAlumni, setEditingAlumni] =
    useState<DashboardAlumni | null>(null);

  // --- state tambahan ---
  const [selectedYear, setSelectedYear] = useState<SelectedYear>("ALL");
  const [search, setSearch] = useState("");

  const loadData = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const { data, error } = await supabase
        .from("alumni")
        .select(
          `
          nim,
          nama_lengkap,
          email,
          jenis_kelamin,
          program_studi,
          tahun_lulus,
          bulan_lulus,
          pekerjaan:pekerjaan (
            nama_perusahaan,
            jenis_instansi,
            hubungan_bidang,
            tingkat_pendidikan_sesuai
          )
        `
        )
        .order("nim", { ascending: true });

      if (error) {
        console.error("Error load alumni:", error);
        setErrorMsg("Gagal memuat data alumni: " + error.message);
        return;
      }

      const rows = (data ?? []) as RawAlumni[];

      const mapped: DashboardAlumni[] = rows.map((row) => {
        // kalau ada banyak pekerjaan → ambil yang pertama dulu
        const jobArr = row.pekerjaan ?? [];
        const job: RawPekerjaan | undefined =
          Array.isArray(jobArr) && jobArr.length > 0 ? jobArr[0] : undefined;

        const statusPekerjaan =
          job && job.nama_perusahaan ? "Bekerja" : "-";

        return {
          nim: row.nim,
          nama: row.nama_lengkap,
          email: row.email ?? null,
          programStudi: row.program_studi,
          jenisKelamin: row.jenis_kelamin ?? null,
          tahunLulus: row.tahun_lulus ?? null,
          bulanLulus: row.bulan_lulus ?? null,

          statusPekerjaan,
          jenisInstansi: job?.jenis_instansi ?? null,
          hubunganBidang: job?.hubungan_bidang ?? null,
          tingkatPendidikanSesuai: job?.tingkat_pendidikan_sesuai ?? null,
        };
      });

      setList(mapped);

      // kalau belum ada pilihan tahun → pilih tahun terbaru
      if (mapped.length > 0 && selectedYear === "ALL") {
        const tahunAda = mapped
          .map((a) => a.tahunLulus)
          .filter((t): t is number => t !== null);
        if (tahunAda.length > 0) {
          const maxYear = Math.max(...tahunAda);
          setSelectedYear(maxYear);
        }
      }
    } catch (err: any) {
      console.error("Unexpected error load alumni:", err);
      setErrorMsg(
        "Gagal memuat data alumni: " + (err?.message ?? "Unknown error")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // daftar tahun (buat daftar "folder")
  const yearOptions = useMemo(() => {
    const set = new Set<number>();
    list.forEach((a) => {
      if (a.tahunLulus) set.add(a.tahunLulus);
    });
    return Array.from(set).sort((a, b) => b - a); // descending, tahun terbaru di atas
  }, [list]);

  // hasil filter berdasarkan tahun (untuk tabel utama)
  const filteredByYear = useMemo(() => {
    if (selectedYear === "ALL") return list;
    return list.filter((a) => a.tahunLulus === selectedYear);
  }, [list, selectedYear]);

  // hasil pencarian global (NIM / nama / email)
  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return list.filter((a) => {
      const haystack =
        (a.nim + " " + a.nama + " " + (a.email ?? "")).toLowerCase();
      return haystack.includes(q);
    });
  }, [list, search]);

  return (
    <div className="space-y-4">
      <header className="mb-2">
        <h1 className="text-xl font-semibold text-slate-900">
          Data Alumni (Master Data)
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Kelola data alumni &amp; perbarui data pekerjaan untuk tracer study.
        </p>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* --- SEARCH GLOBAL (TABEL ATAS) --- */}
      <section className="bg-white rounded-2xl shadow px-4 py-3 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex-1 min-w-[260px]">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cari NIM / Nama / Email
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="contoh: 41522010001 / Andi / @gmail.com"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setSearch("")}
              className="px-3 py-2 rounded-xl border text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 rounded-xl bg-blue-600 text-xs font-semibold text-white shadow hover:bg-blue-700"
            >
              Refresh Data
            </button>
          </div>
        </div>

        {/* TABEL HASIL PENCARIAN */}
        <div>
          <h2 className="text-xs font-semibold text-slate-700 mb-2">
            Hasil Pencarian
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-[800px] text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    NIM
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Nama
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Program Studi
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Tahun Lulus
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Status Pekerjaan
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Jenis Instansi
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Hubungan Bidang
                  </th>
                  <th className="px-3 py-2 border-b text-center font-semibold text-slate-900">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {search.trim() === "" ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-3 py-3 text-center text-slate-400"
                    >
                      Ketik kata kunci untuk mencari alumni.
                    </td>
                  </tr>
                ) : searchResults.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-3 py-3 text-center text-slate-500"
                    >
                      Tidak ada alumni yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  searchResults.map((a) => (
                    <tr key={`search-${a.nim}`} className="border-b">
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.nim}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.nama}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.programStudi}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.tahunLulus ?? "-"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.statusPekerjaan}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.jenisInstansi ?? "-"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {a.hubunganBidang ?? "-"}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => setEditingAlumni(a)}
                          className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white shadow hover:bg-blue-700"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* --- BAGIAN FOLDER TAHUN + TABEL UTAMA --- */}
      {loading ? (
        <div className="bg-white rounded-2xl shadow p-6 text-sm text-slate-600">
          Memuat data alumni...
        </div>
      ) : (
        <section className="flex flex-col lg:flex-row gap-4">
          {/* “Folder” Tahun Lulus */}
          <aside className="lg:w-64 bg-white rounded-2xl shadow p-4 h-max">
            <h2 className="text-sm font-semibold text-slate-900 mb-2">
              Tahun Lulus
            </h2>
            <ul className="space-y-1 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => setSelectedYear("ALL")}
                  className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between ${
                    selectedYear === "ALL"
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <span>📁 Semua Tahun</span>
                  <span className="text-[10px]">
                    {list.length} data
                  </span>
                </button>
              </li>

              {yearOptions.map((year) => {
                const count = list.filter(
                  (a) => a.tahunLulus === year
                ).length;
                const active = selectedYear === year;
                return (
                  <li key={year}>
                    <button
                      type="button"
                      onClick={() => setSelectedYear(year)}
                      className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between ${
                        active
                          ? "bg-blue-100 text-blue-800 font-semibold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span>
                        {active ? "📂" : "📁"} {year}
                      </span>
                      <span className="text-[10px]">
                        {count} data
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Tabel utama (pakai AlumniAdmin) */}
          <main className="flex-1">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Tabel Alumni per Tahun
              </h2>
              <p className="text-[11px] text-slate-500">
                Menampilkan{" "}
                <span className="font-semibold">
                  {filteredByYear.length}
                </span>{" "}
                dari <span className="font-semibold">{list.length}</span>{" "}
                alumni
                {selectedYear !== "ALL"
                  ? ` (tahun ${selectedYear})`
                  : ""}
                .
              </p>
            </div>

            <AlumniAdmin
              list={filteredByYear}
              onEditPekerjaan={(alumni: DashboardAlumni) =>
                setEditingAlumni(alumni)
              }
            />
          </main>
        </section>
      )}

      {editingAlumni && (
        <EditPekerjaanModal
          alumni={editingAlumni}
          onClose={() => setEditingAlumni(null)}
          onSaved={async () => {
            setEditingAlumni(null);
            await loadData(); // refresh supaya jenis_instansi & hubungan_bidang ter-update
          }}
        />
      )}
    </div>
  );
}
