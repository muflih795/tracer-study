// app/components/AlumniAdmin.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import type { DashboardAlumni } from "./DashboardProdiClient";

type Props = {
  list: DashboardAlumni[];
  fixedProdi?: string | null;
  onEditPekerjaan?: (alumni: DashboardAlumni) => void;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50];

export default function AlumniAdmin({
  list,
  fixedProdi,
  onEditPekerjaan,
}: Props) {
  const [search, setSearch] = useState("");
  const [filterProdi, setFilterProdi] = useState<string>(fixedProdi ?? "ALL");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // kalau fixedProdi di-set dari login prodi
  useEffect(() => {
    if (fixedProdi) {
      setFilterProdi(fixedProdi);
      setCurrentPage(1);
    }
  }, [fixedProdi]);

  const prodiOptions = useMemo(() => {
    if (fixedProdi) return [fixedProdi];

    const set = new Set<string>();
    list.forEach((a) => {
      if (a.programStudi) set.add(a.programStudi);
    });
    return Array.from(set).sort();
  }, [list, fixedProdi]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return list.filter((a) => {
      if (fixedProdi && a.programStudi !== fixedProdi) return false;
      if (filterProdi !== "ALL" && a.programStudi !== filterProdi) return false;

      if (!q) return true;

      const haystack = (
        (a.nim || "") +
        " " +
        (a.nama || "") +
        " " +
        (a.programStudi || "")
      ).toLowerCase();

      return haystack.includes(q);
    });
  }, [list, search, filterProdi, fixedProdi]);

  const totalData = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalData / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalData);
  const pageRows: DashboardAlumni[] = filtered.slice(startIndex, endIndex);

  const handleChangePageSize = (value: number) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  const pageNumbers = useMemo(() => {
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    let start = safeCurrentPage - 2;
    let end = safeCurrentPage + 2;

    if (start < 1) {
      start = 1;
      end = maxVisible;
    } else if (end > totalPages) {
      end = totalPages;
      start = totalPages - maxVisible + 1;
    }

    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [safeCurrentPage, totalPages]);

  // badge default "Belum diatur"
  const renderBadgeBelumDiatur = () => (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
      Belum diatur
    </span>
  );

  // Export CSV
  const handleExportCSV = () => {
    if (filtered.length === 0) return;

    const header = [
      "NIM",
      "Nama",
      "Program Studi",
      "Tahun Lulus",
      "Bulan Lulus",
      "Jenis Kelamin",
      "Status Pekerjaan",
      "Jenis Instansi",
      "Hubungan Bidang",
      "Tingkat Pendidikan Sesuai",
    ];

    const rows = filtered.map((a) => [
      a.nim,
      a.nama,
      a.programStudi,
      a.tahunLulus ?? "",
      a.bulanLulus ?? "",
      a.jenisKelamin ?? "",
      a.statusPekerjaan ?? "",
      a.jenisInstansi ?? "",
      a.hubunganBidang ?? "",
      a.tingkatPendidikanSesuai ?? "",
    ]);

    const csvContent =
      [header, ...rows]
        .map((row) =>
          row
            .map((cell) => {
              const v = String(cell ?? "");
              if (v.includes(",") || v.includes('"') || v.includes("\n")) {
                return `"${v.replace(/"/g, '""')}"`;
              }
              return v;
            })
            .join(",")
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "data_alumni_admin.csv";
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white rounded-2xl shadow p-4 mt-4">
      {/* HEADER CONTROL BAR */}
      <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
        <div className="flex-1 min-w-[240px]">
          <input
            type="text"
            placeholder="Cari NIM / Nama..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full border rounded-xl px-4 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            className="border rounded-lg px-3 py-2 text-sm bg-white shadow-sm"
            value={filterProdi}
            onChange={(e) => {
              setFilterProdi(e.target.value);
              setCurrentPage(1);
            }}
            disabled={!!fixedProdi}
          >
            {!fixedProdi && <option value="ALL">Semua Prodi</option>}
            {prodiOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg px-3 py-2 text-sm bg-white shadow-sm"
            value={pageSize}
            onChange={(e) => handleChangePageSize(Number(e.target.value))}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} data
              </option>
            ))}
          </select>

          <button
            onClick={handleExportCSV}
            className="bg-green-500 hover:bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* TABEL */}
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                NIM
              </th>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Nama
              </th>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Program Studi
              </th>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Tahun Lulus
              </th>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Status Pekerjaan
              </th>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Jenis Instansi
              </th>
              <th className="text-left px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Hubungan Bidang
              </th>
              <th className="text-center px-4 py-2 border-b text-xs font-semibold text-slate-900">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="text-center text-slate-500 py-6 text-sm"
                >
                  Tidak ada data yang cocok dengan filter.
                </td>
              </tr>
            ) : (
              pageRows.map((a, idx) => (
                <tr
                  key={a.nim}
                  className={`border-b last:border-b-0 hover:bg-blue-50 transition ${
                    idx % 2 === 1 ? "bg-slate-50" : "bg-white"
                  }`}
                >
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.nim}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.nama}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.programStudi}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.tahunLulus ?? "-"}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.statusPekerjaan ?? "-"}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.jenisInstansi ?? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                        Belum diatur
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-slate-800">
                    {a.hubunganBidang ?? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                        Belum diatur
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <button
                      onClick={() => onEditPekerjaan?.(a)}
                      className="bg-blue-500 hover:bg-blue-600 text-white text-xs px-3 py-1 rounded-lg shadow-sm"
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

      {/* FOOTER PAGINATION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mt-3 gap-3">
        <div className="text-xs text-slate-700">
          {totalData === 0 ? (
            "Tidak ada data."
          ) : (
            <>
              Menampilkan{" "}
              <span className="font-semibold">{startIndex + 1}</span> -{" "}
              <span className="font-semibold">{endIndex}</span> dari{" "}
              <span className="font-semibold">{totalData}</span> data
            </>
          )}
        </div>

        <div className="flex items-center gap-2 justify-end text-sm">
          <button
            onClick={() => goToPage(1)}
            className={`px-3 py-1 rounded-full border text-xs md:text-sm ${
              safeCurrentPage === 1
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-white hover:bg-slate-100"
            }`}
          >
            « Pertama
          </button>

          <button
            onClick={() => goToPage(safeCurrentPage - 1)}
            className={`px-3 py-1 rounded-full border text-xs md:text-sm ${
              safeCurrentPage === 1
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-white hover:bg-slate-100"
            }`}
          >
            ‹ Sebelumnya
          </button>

          {pageNumbers.map((p) => (
            <button
              key={p}
              onClick={() => goToPage(p)}
              className={`px-3 py-1 rounded-full border text-xs md:text-sm ${
                p === safeCurrentPage
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white hover:bg-slate-100"
              }`}
            >
              {p}
            </button>
          ))}

          <button
            onClick={() => goToPage(safeCurrentPage + 1)}
            className={`px-3 py-1 rounded-full border text-xs md:text-sm ${
              safeCurrentPage === totalPages
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-white hover:bg-slate-100"
            }`}
          >
            Selanjutnya ›
          </button>

          <button
            onClick={() => goToPage(totalPages)}
            className={`px-3 py-1 rounded-full border text-xs md:text-sm ${
              safeCurrentPage === totalPages
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "bg-white hover:bg-slate-100"
            }`}
          >
            Terakhir »
          </button>
        </div>
      </div>
    </section>
  );
}
