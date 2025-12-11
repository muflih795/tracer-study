// app/components/OlapFilterBar.tsx
"use client";

import { FactRow } from "./OlapDashboardClient";

type Props = {
  rows: FactRow[];
  programOptions: string[]; // masih ada di props tapi tidak dipakai
  tahunOptions: string[];
  statusOptions: string[];

  prodi: string;
  setProdi: (v: string) => void; // tidak dipakai lagi

  tahun: string;
  setTahun: (v: string) => void;

  status: string;
  setStatus: (v: string) => void;
};

export default function OlapFilterBar({
  rows,
  programOptions, // eslint-disable-line @typescript-eslint/no-unused-vars
  statusOptions,
  tahunOptions,
  prodi,
  setProdi, // eslint-disable-line @typescript-eslint/no-unused-vars
  tahun,
  setTahun,
  status,
  setStatus,
}: Props) {
  const total = rows.length;

  return (
    <section className="bg-white rounded-2xl shadow p-4 flex flex-wrap gap-4 items-end">
      {/* Program Studi - FIX sesuai prodi login (bukan dropdown lagi) */}
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">
          Program Studi
        </label>
        <div className="border rounded-lg px-3 py-2 text-sm bg-white text-gray-900 min-w-[220px]">
          {prodi || "-"}
        </div>
      </div>

      {/* Tahun Lulus */}
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">
          Tahun Lulus
        </label>
        <select
          className="border rounded-lg px-3 py-2 text-sm bg-white text-gray-900"
          value={tahun}
          onChange={(e) => setTahun(e.target.value)}
        >
          <option value="ALL">Semua</option>
          {tahunOptions.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Status Pekerjaan */}
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">
          Status Pekerjaan
        </label>
        <select
          className="border rounded-lg px-3 py-2 text-sm bg-white text-gray-900"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="ALL">Semua</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* info total baris */}
      <div className="ml-auto text-xs text-gray-500">
        Total baris data: <span className="font-semibold">{total}</span>
      </div>
    </section>
  );
}
