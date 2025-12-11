// app/components/OlapDashboardClient.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

import OlapFilterBar from "./OlapFilterBar";
import OlapStats from "./OlapStats";
import OlapCharts from "./OlapCharts";
import OlapPivotMatrix from "./OlapPivotMatrix";
import OlapExport from "./OlapExport";

export type FactRow = {
  nim: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  program_studi: string;
  tahun_lulus: number | null;
  status_lulus: string;
  status_pekerjaan: string;
  jenis_instansi: string; // kategori instansi
};

export type GroupItem = { label: string; value: number };

// ====== fungsi deteksi kategori instansi (otomatis) ======
function deteksiKategoriInstansi(
  namaPerusahaan: string | null | undefined,
  jenisInstansiDb: string | null | undefined
): string {
  const j = (jenisInstansiDb ?? "").toLowerCase();
  if (j.includes("bumn")) return "BUMN";
  if (j.includes("pemerintah")) return "Instansi Pemerintah";
  if (j.includes("swasta")) return "Swasta";
  if (j.includes("pendidikan") || j.includes("kampus")) {
    return "Lembaga Pendidikan";
  }

  const n = (namaPerusahaan ?? "").toLowerCase();
  if (!n) return "Tidak diketahui";

  const contains = (kw: string) => n.includes(kw);

  const bumnKeywords = [
    "persero",
    "perum",
    "bumn",
    "pertamina",
    "perusahaan listrik negara",
    "pln",
    "telkom",
    "kai",
    "kereta api",
    "pupuk sriwijaya",
    "pupuk indonesia",
    "garuda",
    "damri",
    "bri",
    "bank rakyat indonesia",
    "bni",
    "bank negara indonesia",
    "btn",
    "mandiri",
  ];
  if (bumnKeywords.some(contains)) return "BUMN";

  const pemKeywords = [
    "dinas",
    "kementerian",
    "pemkab",
    "pemkot",
    "pemprov",
    "bappeda",
    "upt",
    "balai",
    "dprd",
    "bpk",
    "bkpsdm",
    "sekretariat daerah",
  ];
  if (pemKeywords.some(contains)) return "Instansi Pemerintah";

  const eduKeywords = [
    "universitas",
    "politeknik",
    "sekolah",
    "smk",
    "sma",
    "stmik",
    "stie",
    "akademi",
    "institut",
    "kampus",
  ];
  if (eduKeywords.some(contains)) return "Lembaga Pendidikan";

  if (n.includes(" tbk")) return "Swasta (Tbk)";
  if (n.includes(" pt ")) return "Swasta";

  return "Swasta";
}

type Filters = {
  programStudi: string;
  tahunLulus: string;
  statusPekerjaan: string;
};

// 👇 PROPS BARU
type OlapDashboardClientProps = {
  defaultProgramStudi?: string; // misal: "Teknik Informatika"
};

export default function OlapDashboardClient({
  defaultProgramStudi,
}: OlapDashboardClientProps) {
  // kalau defaultProgramStudi dikirim, langsung pakai itu sebagai prodi user
  const [userProdi, setUserProdi] = useState<string | null>(
    defaultProgramStudi ?? null
  );
  const [userLoaded, setUserLoaded] = useState<boolean>(
    !!defaultProgramStudi
  );

  const [rows, setRows] = useState<FactRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState<Filters>({
    programStudi: "ALL",
    tahunLulus: "ALL",
    statusPekerjaan: "ALL",
  });

  // ====== 0) Ambil program_studi dari user login (HANYA kalau props tidak ada) ======
  useEffect(() => {
    if (defaultProgramStudi) {
      // prodi sudah ditentukan dari luar
      setUserProdi(defaultProgramStudi);
      setUserLoaded(true);
      return;
    }

    const getUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        console.error("Gagal mengambil user:", error);
        setUserLoaded(true);
        return;
      }
      const meta = data.user?.user_metadata as any | undefined;
      const prodi = meta?.program_studi ?? null;
      setUserProdi(prodi);
      setUserLoaded(true);
    };

    getUser();
  }, [defaultProgramStudi]);

  // sinkronkan filter programStudi dengan prodi user
  useEffect(() => {
    if (userProdi) {
      setFilters((f) => ({
        ...f,
        programStudi: userProdi,
      }));
    }
  }, [userProdi]);

  // ====== 1) LOAD DATA FACT TABLE (TERFILTER PRODI) ======
  useEffect(() => {
    if (!userProdi) {
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("alumni")
        .select(`
          nim,
          nama_lengkap,
          jenis_kelamin,
          program_studi,
          tahun_lulus,
          tracer_study (
            status_lulus
          ),
          pekerjaan (
            nama_perusahaan,
            jenis_instansi
          )
        `)
        .eq("program_studi", userProdi); // 🔥 HANYA PRODI LOGIN

      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }

      const raw = Array.isArray(data) ? data : [];

      const mapped: FactRow[] = raw.map((r: any) => {
        const tracer = Array.isArray(r.tracer_study)
          ? r.tracer_study[0]
          : r.tracer_study;

        const pekerjaan = Array.isArray(r.pekerjaan)
          ? r.pekerjaan[0]
          : r.pekerjaan;

        const status_lulus: string =
          tracer?.status_lulus ?? "Tidak diketahui";
        const s = status_lulus.toLowerCase();

        let status_pekerjaan = "Belum Bekerja / Belum Terdata";
        if (s.includes("wira")) status_pekerjaan = "Wirausaha";
        else if (s.includes("pendidik") || s.includes("lanjut"))
          status_pekerjaan = "Studi Lanjut";
        else if (s.includes("bekerja")) status_pekerjaan = "Bekerja";

        const jenis_instansi = deteksiKategoriInstansi(
          pekerjaan?.nama_perusahaan,
          pekerjaan?.jenis_instansi
        );

        return {
          nim: r.nim,
          nama_lengkap: r.nama_lengkap ?? "",
          jenis_kelamin: r.jenis_kelamin ?? "Tidak diketahui",
          program_studi: r.program_studi ?? "Tidak diketahui",
          tahun_lulus: r.tahun_lulus ?? null,
          status_lulus,
          status_pekerjaan,
          jenis_instansi,
        };
      });

      setRows(mapped);
      setLoading(false);
    };

    load();
  }, [userProdi]);

  // ====== 2) OPTIONS UNTUK FILTER ======
  const programOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.program_studi))).sort(),
    [rows]
  );

  const tahunOptions = useMemo(
    () =>
      Array.from(
        new Set(
          rows
            .map((r) => r.tahun_lulus)
            .filter((t): t is number => t !== null)
        )
      )
        .sort((a, b) => a - b)
        .map((t) => String(t)),
    [rows]
  );

  const statusPekerjaanOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status_pekerjaan))),
    [rows]
  );

  // ====== 3) FILTERING ======
  const filteredRows = useMemo(
    () =>
      rows.filter((r) => {
        if (
          filters.programStudi !== "ALL" &&
          r.program_studi !== filters.programStudi
        )
          return false;

        if (
          filters.tahunLulus !== "ALL" &&
          String(r.tahun_lulus) !== filters.tahunLulus
        )
          return false;

        if (
          filters.statusPekerjaan !== "ALL" &&
          r.status_pekerjaan !== filters.statusPekerjaan
        )
          return false;

        return true;
      }),
    [rows, filters]
  );

  // ====== 4) AGREGASI ======
  const groupCount = (arr: FactRow[], key: (r: FactRow) => any): GroupItem[] => {
    const map = new Map<string, number>();
    for (const r of arr) {
      const rawKey = key(r);
      const label =
        rawKey === null || rawKey === undefined || rawKey === ""
          ? "Tidak diketahui"
          : String(rawKey);
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([label, value]) => ({
      label,
      value,
    }));
  };

  const byProgramStudi = groupCount(filteredRows, (r) => r.program_studi);
  const byJenisKelamin = groupCount(filteredRows, (r) => r.jenis_kelamin);
  const byStatusPekerjaan = groupCount(
    filteredRows,
    (r) => r.status_pekerjaan
  );
  const byJenisInstansi = groupCount(
    filteredRows,
    (r) => r.jenis_instansi
  );

  const tahunList = Array.from(
    new Set(
      filteredRows
        .map((r) => r.tahun_lulus)
        .filter((t): t is number => t !== null)
    )
  ).sort((a, b) => a - b);

  const pivot: Record<number, Record<string, number>> = {};
  for (const tahun of tahunList) {
    pivot[tahun] = {};
    for (const row of filteredRows.filter(
      (r) => r.tahun_lulus === tahun
    )) {
      const k = row.status_pekerjaan;
      pivot[tahun][k] = (pivot[tahun][k] ?? 0) + 1;
    }
  }

  // ====== 5) RENDER ======

  if (!userLoaded) {
    return (
      <main className="p-6">
        <div className="bg-white rounded-2xl shadow p-6 text-gray-600">
          Memuat akun pengguna...
        </div>
      </main>
    );
  }

  if (!userProdi) {
    return (
      <main className="p-6">
        <div className="bg-white rounded-2xl shadow p-6">
          <h1 className="text-lg font-semibold mb-2 text-red-600">
            Program studi belum diset pada akun ini
          </h1>
          <p className="text-sm text-gray-700">
            Tidak ditemukan <code>user_metadata.program_studi</code> pada
            data login. Minta admin menambahkan{" "}
            <strong>program_studi</strong> di Supabase Auth agar Laporan
            OLAP bisa memuat data yang benar.
          </p>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="p-6">
        <div className="bg-white rounded-2xl shadow p-6 text-gray-600">
          Memuat data OLAP untuk prodi {userProdi}...
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 space-y-6">
      {/* FILTER BAR */}
      <OlapFilterBar
        rows={rows}
        programOptions={programOptions}
        tahunOptions={tahunOptions}
        statusOptions={statusPekerjaanOptions}
        prodi={filters.programStudi}
        setProdi={(v: string) =>
          setFilters((f) => ({ ...f, programStudi: v }))
        }
        tahun={filters.tahunLulus}
        setTahun={(v: string) =>
          setFilters((f) => ({ ...f, tahunLulus: v }))
        }
        status={filters.statusPekerjaan}
        setStatus={(v: string) =>
          setFilters((f) => ({ ...f, statusPekerjaan: v }))
        }
      />

      {/* KPI */}
      <OlapStats filtered={filteredRows} />

      {/* CHARTS */}
      <OlapCharts
        byProgram={byProgramStudi}
        byGender={byJenisKelamin}
        byStatusKerja={byStatusPekerjaan}
        byJenisInstansi={byJenisInstansi}
      />

      {/* PIVOT TABLE */}
      <OlapPivotMatrix pivot={pivot} yearList={tahunList} />

      {/* EXPORT */}
      <OlapExport filtered={filteredRows} pivot={pivot} />
    </main>
  );
}
