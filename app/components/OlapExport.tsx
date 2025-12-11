// app/components/OlapExport.tsx
"use client";

import { FactRow } from "./types";

type Props = {
  filtered: FactRow[];
  pivot: Record<number, Record<string, number>>;
};

export default function OlapExport({ filtered, pivot }: Props) {
  const exportFactCSV = () => {
    const header = [
      "NIM",
      "Nama",
      "Program Studi",
      "Tahun Lulus",
      "Jenis Kelamin",
      "Status Lulus",
      "Status Pekerjaan",
      "Jenis Instansi",
    ];

    const rows = filtered.map((r) => [
      r.nim,
      r.nama_lengkap,
      r.program_studi,
      r.tahun_lulus ?? "",
      r.jenis_kelamin,
      r.status_lulus,
      r.status_pekerjaan,
      r.jenis_instansi,
    ]);

    const csv =
      [header, ...rows]
        .map((row) =>
          row
            .map((val) =>
              `"${String(val).replace(/"/g, '""')}"`
            )
            .join(",")
        )
        .join("\n") + "\n";

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "olap_alumni_filtered.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPivotCSV = () => {
    const years = Object.keys(pivot)
      .map((y) => Number(y))
      .sort((a, b) => a - b);

    const statusSet = new Set<string>();
    for (const y of years) {
      Object.keys(pivot[y]).forEach((s) => statusSet.add(s));
    }
    const statusList = Array.from(statusSet);

    const header = ["Tahun Lulus", ...statusList];

    const rows = years.map((y) => [
      y,
      ...statusList.map((s) => pivot[y]?.[s] ?? 0),
    ]);

    const csv =
      [header, ...rows]
        .map((row) =>
          row
            .map((val) =>
              `"${String(val).replace(/"/g, '""')}"`
            )
            .join(",")
        )
        .join("\n") + "\n";

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "olap_pivot_tahun_status.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="flex flex-wrap gap-3">
      <button
        onClick={exportFactCSV}
        className="px-4 py-2 text-sm font-semibold rounded-lg bg-green-600 text-white hover:bg-green-700"
      >
        Export Data Alumni (Filter) CSV
      </button>
      <button
        onClick={exportPivotCSV}
        className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
      >
        Export Matriks Tahun × Status CSV
      </button>
    </section>
  );
}
