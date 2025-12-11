"use client";

import { useEffect, useMemo, useState } from "react";
import StatCard from "./StatCard";
import DashboardCharts from "./DashboardCharts";
import AlumniTable from "./AlumniTable";
import { supabase } from "@/lib/supabaseClient";

type RawTracer = { status_lulus: string | null } | null;
type RawPekerjaan = {
  waktu_mendapat_pekerjaan: string | null;
  nama_perusahaan: string | null;
  jenis_instansi: string | null;
  hubungan_bidang: string | null;
  tingkat_pendidikan_sesuai: string | null;
} | null;

export type DashboardAlumni = {
  nim: string;
  nama: string;
  programStudi: string;
  tahunLulus: number | null;
  bulanLulus: string | null;
  jenisKelamin: string | null;
  statusLulus: string;
  statusPekerjaan: string;
  jenisInstansi: string;
  hubunganBidang: string;
  tingkatPendidikanSesuai: string;
  waktuTungguBulan: number | null;
};

export type YearSummary = {
  year: number;
  total: number;
  bekerja: number;
};

export type DistribItem = {
  name: string;
  value: number;
};

// ====== FUNGSI DETEKSI KATEGORI INSTANSI (OTOMATIS) ======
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

type DashboardProdiClientProps = {
  fixedProgramStudi?: string; // contoh: "Teknik Informatika"
};

export default function DashboardProdiClient({
  fixedProgramStudi,
}: DashboardProdiClientProps) {
  // prodi user diambil dari prop (hasil query profiles di page.tsx)
  const [userProdi, setUserProdi] = useState<string | null>(
    fixedProgramStudi ?? null
  );
  const [userLoaded, setUserLoaded] = useState<boolean>(!!fixedProgramStudi);

  const [list, setList] = useState<DashboardAlumni[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // kalau prop berubah (harusnya jarang), sinkronkan
  useEffect(() => {
    if (fixedProgramStudi) {
      setUserProdi(fixedProgramStudi);
      setUserLoaded(true);
    }
  }, [fixedProgramStudi]);

  // fallback: kalau tidak ada fixedProgramStudi, boleh ambil dari metadata (opsional)
  useEffect(() => {
    if (fixedProgramStudi) return; // sudah di-set dari luar

    const getUserProdiFromMeta = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        console.error("Gagal mengambil user:", error);
        setUserLoaded(true);
        return;
      }

      const meta = data.user.user_metadata as any;
      const prodi = meta?.program_studi ?? null;
      setUserProdi(prodi);
      setUserLoaded(true);
    };

    getUserProdiFromMeta();
  }, [fixedProgramStudi]);

  // 2) Ambil data alumni untuk prodi user
  useEffect(() => {
    if (!userProdi) {
      setLoadingData(false);
      return;
    }

    const load = async () => {
      setLoadingData(true);

      const { data, error } = await supabase
        .from("alumni")
        .select(
          `
          nim,
          nama_lengkap,
          jenis_kelamin,
          program_studi,
          tahun_lulus,
          bulan_lulus,
          tracer_study (
            status_lulus
          ),
          pekerjaan (
            waktu_mendapat_pekerjaan,
            nama_perusahaan,
            jenis_instansi,
            hubungan_bidang,
            tingkat_pendidikan_sesuai
          )
        `
        )
        .eq("program_studi", userProdi); // filter prodi login

      if (error) {
        console.error(error);
        setLoadingData(false);
        return;
      }

      const rawList: any[] = data ?? [];

      const mapped: DashboardAlumni[] = rawList.map((a) => {
        const tracer: RawTracer = Array.isArray(a.tracer_study)
          ? a.tracer_study[0]
          : a.tracer_study;
        const pekerjaan: RawPekerjaan = Array.isArray(a.pekerjaan)
          ? a.pekerjaan[0]
          : a.pekerjaan;

        const statusLulus = tracer?.status_lulus ?? "Tidak diketahui";
        const s = statusLulus.toLowerCase();

        let statusPekerjaan = "Belum Bekerja / Belum Terdata";
        if (s.includes("wira")) statusPekerjaan = "Wirausaha";
        else if (s.includes("pendidik") || s.includes("lanjut"))
          statusPekerjaan = "Studi Lanjut";
        else if (s.includes("bekerja")) statusPekerjaan = "Bekerja";

        const jenisInstansi = deteksiKategoriInstansi(
          pekerjaan?.nama_perusahaan,
          pekerjaan?.jenis_instansi
        );

        const hubunganBidang = pekerjaan?.hubungan_bidang ?? "Tidak diketahui";
        const tingkatPendidikanSesuai =
          pekerjaan?.tingkat_pendidikan_sesuai ?? "Tidak diketahui";

        let waktuTungguBulan: number | null = null;
        if (a.tahun_lulus && pekerjaan?.waktu_mendapat_pekerjaan) {
          const d = new Date(pekerjaan.waktu_mendapat_pekerjaan);
          const diffYear = d.getFullYear() - a.tahun_lulus;
          waktuTungguBulan = diffYear * 12;
        }

        return {
          nim: a.nim,
          nama: a.nama_lengkap ?? "",
          programStudi: a.program_studi ?? "Tidak diketahui",
          tahunLulus: a.tahun_lulus ?? null,
          bulanLulus: a.bulan_lulus ?? null,
          jenisKelamin: a.jenis_kelamin ?? null,
          statusLulus,
          statusPekerjaan,
          jenisInstansi,
          hubunganBidang,
          tingkatPendidikanSesuai,
          waktuTungguBulan,
        };
      });

      setList(mapped);
      setLoadingData(false);
    };

    load();
  }, [userProdi]);

  // 3) Hitung KPI & distribusi chart
  const kpi = useMemo(() => {
    const jumlahAlumni = list.length;

    const countByStatus = (status: string) =>
      list.filter((a) => a.statusPekerjaan === status).length;

    const totalBekerja = countByStatus("Bekerja");
    const totalWirausaha = countByStatus("Wirausaha");
    const totalLanjutStudi = countByStatus("Studi Lanjut");
    const totalBelumBekerja = countByStatus(
      "Belum Bekerja / Belum Terdata"
    );

    const totalDenganStatus =
      totalBekerja +
        totalWirausaha +
        totalLanjutStudi +
        totalBelumBekerja || 1;

    const persenBekerja = Math.round(
      (totalBekerja / totalDenganStatus) * 100
    );
    const persenStudiLanjut = Math.round(
      (totalLanjutStudi / totalDenganStatus) * 100
    );
    const persenWirausaha = Math.round(
      (totalWirausaha / totalDenganStatus) * 100
    );

    const sekarang = new Date().getFullYear();
    const alumni3Tahun = list.filter(
      (a) => a.tahunLulus && a.tahunLulus >= sekarang - 2
    ).length;

    const sesuaiCount = list.filter((a) =>
      (a.hubunganBidang || "").toLowerCase().includes("sesuai")
    ).length;
    const tidakSesuaiCount = list.filter((a) =>
      (a.hubunganBidang || "").toLowerCase().includes("tidak")
    ).length;
    const sesuaiUnknown =
      jumlahAlumni - sesuaiCount - tidakSesuaiCount >= 0
        ? jumlahAlumni - sesuaiCount - tidakSesuaiCount
        : 0;

    const persenSesuai =
      jumlahAlumni > 0
        ? Math.round((sesuaiCount / jumlahAlumni) * 100)
        : 0;

    const waktuTungguValid = list
      .map((a) => a.waktuTungguBulan)
      .filter((v): v is number => v !== null && !Number.isNaN(v));
    const rataWaktuTunggu =
      waktuTungguValid.length > 0
        ? (
            waktuTungguValid.reduce((s, v) => s + v, 0) /
            waktuTungguValid.length
          ).toFixed(1)
        : "-";

    const yearlyMap = new Map<number, YearSummary>();
    for (const a of list) {
      if (!a.tahunLulus) continue;
      if (!yearlyMap.has(a.tahunLulus)) {
        yearlyMap.set(a.tahunLulus, {
          year: a.tahunLulus,
          total: 0,
          bekerja: 0,
        });
      }
      const row = yearlyMap.get(a.tahunLulus)!;
      row.total += 1;
      if (a.statusPekerjaan === "Bekerja") row.bekerja += 1;
    }
    const yearlySummary = Array.from(yearlyMap.values()).sort(
      (a, b) => a.year - b.year
    );

    const mkDistrib = (getter: (a: DashboardAlumni) => string) => {
      const m = new Map<string, number>();
      for (const x of list) {
        const k = getter(x);
        m.set(k, (m.get(k) ?? 0) + 1);
      }
      return Array.from(m.entries()).map(([name, value]) => ({
        name,
        value,
      }));
    };

    const statusDistrib = mkDistrib((a) => a.statusPekerjaan);
    const instansiDistrib = mkDistrib((a) => a.jenisInstansi);
    const genderDistrib = mkDistrib(
      (a) => a.jenisKelamin ?? "Tidak diketahui"
    );
    const kesesuaianDistrib: DistribItem[] = [
      { name: "Sesuai", value: sesuaiCount },
      { name: "Tidak Sesuai", value: tidakSesuaiCount },
      { name: "Tidak diketahui", value: sesuaiUnknown },
    ];

    return {
      jumlahAlumni,
      alumni3Tahun,
      totalBekerja,
      totalWirausaha,
      totalLanjutStudi,
      totalBelumBekerja,
      persenBekerja,
      persenStudiLanjut,
      persenWirausaha,
      persenSesuai,
      sesuaiCount,
      tidakSesuaiCount,
      rataWaktuTunggu,
      yearlySummary,
      statusDistrib,
      instansiDistrib,
      kesesuaianDistrib,
      genderDistrib,
    };
  }, [list]);

  // 4) State khusus tampilan
  if (!userLoaded) {
    return (
      <div className="p-6 text-gray-600">
        Memuat akun pengguna...
      </div>
    );
  }

  if (!userProdi) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-2xl shadow p-6">
          <h1 className="text-lg font-semibold mb-2 text-red-600">
            Program studi belum diset pada akun ini
          </h1>
          <p className="text-sm text-gray-700">
            Program studi untuk akun ini belum diatur di tabel{" "}
            <b>profiles</b> atau metadata. Silakan hubungi admin.
          </p>
        </div>
      </div>
    );
  }

  if (loadingData) {
    return (
      <div className="p-6 text-gray-600">
        Memuat data dashboard untuk prodi {userProdi}...
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* KPI UTAMA */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Alumni Terdata"
          value={`${kpi.jumlahAlumni} Orang`}
          subtitle={`Alumni 3 tahun terakhir: ${kpi.alumni3Tahun}`}
        />
        <StatCard
          title="Alumni Bekerja"
          value={kpi.totalBekerja}
          subtitle={`${kpi.persenBekerja}% dari alumni bersatus`}
        />
        <StatCard
          title="Studi Lanjut"
          value={kpi.totalLanjutStudi}
          subtitle={`${kpi.persenStudiLanjut}% dari alumni bersatus`}
        />
        <StatCard
          title="Wirausaha"
          value={kpi.totalWirausaha}
          subtitle={`${kpi.persenWirausaha}% dari alumni bersatus`}
        />
      </div>

      {/* KPI Tambahan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Belum Bekerja / Belum Terdata"
          value={kpi.totalBelumBekerja}
        />
        <StatCard
          title="Kesesuaian Bidang"
          value={`${kpi.persenSesuai}% Sesuai`}
          subtitle={`${kpi.sesuaiCount} sesuai, ${kpi.tidakSesuaiCount} tidak sesuai`}
        />
        <StatCard
          title="Rata-rata Waktu Tunggu"
          value={
            kpi.rataWaktuTunggu === "-"
              ? "-"
              : `${kpi.rataWaktuTunggu} bulan (perkiraan)`
          }
        />
      </div>

      {/* CHART BIDANG OLAP */}
      <DashboardCharts
        yearlySummary={kpi.yearlySummary}
        statusDistrib={kpi.statusDistrib}
        instansiDistrib={kpi.instansiDistrib}
        kesesuaianDistrib={kpi.kesesuaianDistrib}
        genderDistrib={kpi.genderDistrib}
      />

      {/* TABEL ALUMNI */}
      <AlumniTable list={list} fixedProdi={userProdi} />
    </div>
  );
}
