"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Papa from "papaparse";

// ------------------------------------
// Tipe data dari tabel utama (hasil ETL)
// ------------------------------------
type AlumniRow = {
  nim: string;
  nama_lengkap: string | null;
  program_studi: string | null;
  tahun_lulus: number | null;
  email: string | null;
};

type TracerRow = {
  nim: string;
  status_lulus: string; // enum di DB, di sini cukup string
};

type PekerjaanRow = {
  nim: string;
  nama_perusahaan: string | null;
  jenis_instansi: string | null;
  hubungan_bidang: string | null;
  tingkat_pendidikan_sesuai: string | null;
};

// ------------------------------------
// Tipe untuk insert ke tracer_form_raw
// ------------------------------------
type TracerFormRawInsert = {
  submission_id: string;
  submitter?: string | null;
  submission_date?: string | null;
  nim?: string | null;
  nama_lengkap?: string | null;
  jenis_kelamin?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  alamat_jalan?: string | null;
  alamat_kota?: string | null;
  alamat_provinsi?: string | null;
  kode_pos?: string | null;
  no_wa?: string | null;
  email?: string | null;
  linkedin?: string | null;
  instagram?: string | null;
  nik?: string | null;
  npwp?: string | null;
  program_reguler?: string | null;
  program_studi_raw?: string | null;
  lokasi_kampus?: string | null;
  sumber_dana_kuliah?: string | null;
  tahun_lulus_raw?: string | null;
  bulan_lulus_raw?: string | null;
  status_setelah_lulus?: string | null;
  tanggal_dapat_kerja?: string | null;
  nama_perusahaan?: string | null;
  lokasi_tempat_kerja?: string | null;
  posisi?: string | null;
  divisi?: string | null;
  gaji_pokok_raw?: string | null;
  gaji_lembur_raw?: string | null;
  gaji_lain_raw?: string | null;
  no_telepon_perusahaan?: string | null;
  email_hrd?: string | null;
  jenis_instansi_raw?: string | null;
  tingkat_tempat_kerja_raw?: string | null;
  nama_atasan?: string | null;
  jabatan_atasan?: string | null;
  hubungan_bidang_raw?: string | null;
  pendidikan_sesuai_raw?: string | null;
};

// ------------------------------------
// Tipe data gabungan untuk grid CLEAN
// ------------------------------------
type CleanRow = {
  nim: string;
  nama: string;
  programStudi: string;
  tahunLulus: number | null;
  email: string | null;

  statusLulus: string | null;

  namaPerusahaan: string;
  jenisInstansi: string;
  hubunganBidang: string;
  tingkatPendidikanSesuai: string;

  isIncomplete: boolean;
  isDuplicateEmail: boolean;
};

// ------------------------------------
// Tipe data untuk PREVIEW tracer_form_raw
// ------------------------------------
type RawPreviewRow = {
  submission_id: string;
  nim: string | null;
  nama_lengkap: string | null;
  program_studi_raw: string | null;
  tahun_lulus_raw: string | null;
  status_setelah_lulus: string | null;
  nama_perusahaan: string | null;
  hubungan_bidang_raw: string | null;
  pendidikan_sesuai_raw: string | null;
};

type FilterKelengkapan = "ALL" | "ONLY_INCOMPLETE" | "ONLY_COMPLETE";
type FilterDuplikat = "ALL" | "ONLY_DUP" | "ONLY_UNIQ";

const BATCH_SIZE = 300;

const nullIfEmpty = (v: any): string | null =>
  v === undefined || v === null || String(v).trim() === "" ? null : String(v);

export default function TabPengelolaanData() {
  // data utama (hasil ETL, dipakai untuk cleaning & publish ke prodi)
  const [rows, setRows] = useState<CleanRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // PREVIEW data mentah tracer_form_raw
  const [rawPreview, setRawPreview] = useState<RawPreviewRow[]>([]);

  // state import CSV
  const [uploadingCsv, setUploadingCsv] = useState(false);

  // state publish
  const [publishing, setPublishing] = useState(false);

  // filter
  const [search, setSearch] = useState("");
  const [filterKelengkapan, setFilterKelengkapan] =
    useState<FilterKelengkapan>("ALL");
  const [filterDuplikat, setFilterDuplikat] =
    useState<FilterDuplikat>("ALL");
  const [filterProdi, setFilterProdi] = useState<string>("ALL");
  const [filterTahun, setFilterTahun] = useState<string>("ALL");

  // --------------------------
  // OPTIONS DROPDOWN (CLEAN)
  // --------------------------
  const prodiOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      if (r.programStudi) set.add(r.programStudi);
    });
    return Array.from(set).sort();
  }, [rows]);

  const tahunOptions = useMemo(() => {
    const set = new Set<number>();
    rows.forEach((r) => {
      if (r.tahunLulus) set.add(r.tahunLulus);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [rows]);

  // ----------------------------------------
  // IMPORT CSV → upsert ke tracer_form_raw
  // ----------------------------------------
  const handleCsvFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCsv(true);
    setErrorMsg("");

    try {
      const text = await file.text();

      const parsed = Papa.parse<any>(text, {
        header: true,
        skipEmptyLines: true,
      });

      if (parsed.errors.length > 0) {
        console.error("CSV parse errors:", parsed.errors);
        throw new Error("Gagal membaca CSV. Cek format file-nya.");
      }

      const rawRows = parsed.data as any[];

      const toInsert: TracerFormRawInsert[] = rawRows
        .map((r) => {
          const submissionId = nullIfEmpty(r["Submission ID"]);
          if (!submissionId) return null;

          const row: TracerFormRawInsert = {
            submission_id: submissionId,
            submitter: nullIfEmpty(r["Submitter"]),
            submission_date: nullIfEmpty(r["Submission Date"]),

            nim: nullIfEmpty(r["NIM :"]),
            nama_lengkap: nullIfEmpty(r["Nama Lengkap :"]),
            jenis_kelamin: nullIfEmpty(r["Jenis Kelamin :"]),
            tempat_lahir: nullIfEmpty(r["Tempat Lahir :"]),
            tanggal_lahir: nullIfEmpty(r["Tanggal Lahir :"]),
            alamat_jalan: nullIfEmpty(
              r["[Alamat Tempat Tinggal :] Nama Jalan, RT RW, Kelurahan, Kecamatan"]
            ),
            alamat_kota: nullIfEmpty(
              r["[Alamat Tempat Tinggal :] Kabupaten/Kota"]
            ),
            alamat_provinsi: nullIfEmpty(
              r["[Alamat Tempat Tinggal :] Provinsi"]
            ),
            kode_pos: nullIfEmpty(
              r["[Alamat Tempat Tinggal :] Kode Pos"]
            ),
            no_wa: nullIfEmpty(r["No. Telepon (WA AKTIF) :"]),
            email: nullIfEmpty(r["Alamat Email :"]),
            linkedin: nullIfEmpty(r["Link akun Linkedin :"]),
            instagram: nullIfEmpty(r["Instagram :"]),
            nik: nullIfEmpty(r["NIK :"]),
            npwp: nullIfEmpty(r["NPWP:"]),
            program_reguler: nullIfEmpty(r["Program Reguler :"]),
            program_studi_raw: nullIfEmpty(r["Program Studi :"]),
            lokasi_kampus: nullIfEmpty(r["Lokasi Kampus Studi :"]),
            sumber_dana_kuliah: nullIfEmpty(
              r["Sebutkan sumber dana dalam pembiayaan kuliah?"]
            ),
            tahun_lulus_raw: nullIfEmpty(
              r["Pada tahun berapa Anda lulus?"]
            ),
            bulan_lulus_raw: nullIfEmpty(
              r["Pada bulan apa Anda lulus?"]
            ),
            status_setelah_lulus: nullIfEmpty(
              r["Bagaimana status anda setelah lulus :"]
            ),

            tanggal_dapat_kerja: nullIfEmpty(
              r["Kapan anda mendapatkan Pekerjaan pertama :"]
            ),
            nama_perusahaan: nullIfEmpty(
              r["Nama Perusahaan (Saat ini / yang terakhir Bekerja) :"]
            ),
            lokasi_tempat_kerja: nullIfEmpty(
              r[
                "Dimana lokasi tempat anda bekerja saat ini? (sebutkan Provinsi dan Kabupaten/Kota saja) :"
              ]
            ),
            posisi: nullIfEmpty(
              r[
                "Jenis Posisi / Jabatan (saat ini / yang terakhir Anda Bekerja) :"
              ]
            ),
            divisi: nullIfEmpty(
              r["Keterangan lain Bagian / Divisi :"]
            ),
            gaji_pokok_raw: nullIfEmpty(
              r[
                "Kira-kira berapa pendapatan Anda setiap bulannya dari Pekerjaan Utama Diisi nominal dalam Rupiah tanpa titik"
              ]
            ),
            gaji_lembur_raw: nullIfEmpty(
              r[
                "Kira-kira berapa pendapatan Anda setiap bulannya dari Lembur/ Intensif? Diisi nominal dalam Rupiah tanpa titik."
              ]
            ),
            gaji_lain_raw: nullIfEmpty(
              r[
                "Kira-kira berapa pendapatan Anda setiap bulannya dari Pekerjaan Lainnya? Diisi nominal dalam Rupiah tanpa titik."
              ]
            ),
            no_telepon_perusahaan: nullIfEmpty(
              r["No. Telepon Perusahaan / HRD :"]
            ),
            email_hrd: nullIfEmpty(
              r["Email Perusahaan / HRD :"]
            ),
            jenis_instansi_raw: nullIfEmpty(
              r[
                "Apa jenis perusahaan/instansi/institusi tempat Anda bekerja sekarang?"
              ]
            ),
            tingkat_tempat_kerja_raw: nullIfEmpty(
              r["Tingkat/ Ukuran Tempat Kerja :"]
            ),
            nama_atasan: nullIfEmpty(
              r["Nama Atasan Langsung :"]
            ),
            jabatan_atasan: nullIfEmpty(
              r["Jabatan Atasan Anda :"]
            ),
            hubungan_bidang_raw: nullIfEmpty(
              r["Seberapa erat hubungan antara bidang studi dengan pekerjaan Anda?"]
            ),
            pendidikan_sesuai_raw: nullIfEmpty(
              r[
                "Tingkat pendidikan apa yang paling tepat/sesuai untuk pekerjaan Anda saat ini?"
              ]
            ),
          };

          return row;
        })
        .filter((r): r is TracerFormRawInsert => r !== null);

      if (toInsert.length === 0) {
        throw new Error("Tidak ada baris valid di CSV (Submission ID kosong).");
      }

      // upsert per batch
      for (let i = 0; i < toInsert.length; i += BATCH_SIZE) {
        const chunk = toInsert.slice(i, i + BATCH_SIZE);
        const { error } = await supabase
          .from("tracer_form_raw")
          .upsert(chunk, { onConflict: "submission_id" });

        if (error) {
          console.error("Error upsert tracer_form_raw:", error);
          throw new Error(
            "Gagal menyimpan sebagian data ke tracer_form_raw: " +
              error.message
          );
        }
      }

      alert(
        `Import CSV berhasil (${toInsert.length} baris).\n\nSekarang data mentah sudah masuk ke tabel tracer_form_raw. Jalankan script ETL untuk mengisi tabel alumni / tracer_study / pekerjaan, lalu klik Refresh Data.`
      );

      // reload preview tracer_form_raw
      loadRawPreview();
    } catch (err: any) {
      console.error("Upload CSV error:", err);
      setErrorMsg(
        "Gagal meng-import CSV: " + (err?.message ?? "Unknown error")
      );
    } finally {
      setUploadingCsv(false);
      e.target.value = "";
    }
  };

  // ----------------------------------------
  // LOAD PREVIEW DATA MENTAH (tracer_form_raw)
  // ----------------------------------------
  const loadRawPreview = async () => {
    const { data, error } = await supabase
      .from("tracer_form_raw")
      .select(
        "submission_id, nim, nama_lengkap, program_studi_raw, tahun_lulus_raw, status_setelah_lulus, nama_perusahaan, hubungan_bidang_raw, pendidikan_sesuai_raw"
      )
      .order("submission_id", { ascending: true })
      .limit(200); // biar tidak terlalu berat

    if (error) {
      console.error("Error load tracer_form_raw:", error);
      setErrorMsg(
        "Gagal memuat preview data mentah: " + error.message
      );
      return;
    }

    setRawPreview((data ?? []) as RawPreviewRow[]);
  };

  // ----------------------------------------
  // LOAD DATA BERSIH (alumni + tracer_study + pekerjaan)
  // ----------------------------------------
  const loadCleanData = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const { data: alumniData, error: alumniErr } = await supabase
        .from("alumni")
        .select(
          "nim, nama_lengkap, program_studi, tahun_lulus, email"
        )
        .eq("target_tracer", true);

      if (alumniErr) {
        console.error("Error load alumni:", alumniErr);
        setErrorMsg("Gagal memuat data alumni: " + alumniErr.message);
        setLoading(false);
        return;
      }

      const alumniRows = (alumniData ?? []) as AlumniRow[];

      const { data: tracerData, error: tracerErr } = await supabase
        .from("tracer_study")
        .select("nim, status_lulus");

      if (tracerErr) {
        console.error("Error load tracer_study:", tracerErr);
        setErrorMsg(
          "Gagal memuat data tracer_study: " + tracerErr.message
        );
        setLoading(false);
        return;
      }

      const tracerRows = (tracerData ?? []) as TracerRow[];

      const { data: kerjaData, error: kerjaErr } = await supabase
        .from("pekerjaan")
        .select(
          "nim, nama_perusahaan, jenis_instansi, hubungan_bidang, tingkat_pendidikan_sesuai"
        );

      if (kerjaErr) {
        console.error("Error load pekerjaan:", kerjaErr);
        setErrorMsg("Gagal memuat data pekerjaan: " + kerjaErr.message);
        setLoading(false);
        return;
      }

      const kerjaRows = (kerjaData ?? []) as PekerjaanRow[];

      const tracerMap = new Map<string, TracerRow>();
      tracerRows.forEach((t) => tracerMap.set(t.nim, t));

      const kerjaMap = new Map<string, PekerjaanRow>();
      kerjaRows.forEach((k) => kerjaMap.set(k.nim, k));

      const emailCount = new Map<string, number>();
      alumniRows.forEach((a) => {
        if (!a.email) return;
        const key = a.email.toLowerCase();
        emailCount.set(key, (emailCount.get(key) ?? 0) + 1);
      });

      const merged: CleanRow[] = alumniRows.map((a) => {
        const t = tracerMap.get(a.nim);
        const k = kerjaMap.get(a.nim);

        const statusLulus = t?.status_lulus ?? null;

        const namaPerusahaan = k?.nama_perusahaan ?? "";
        const jenisInstansi = k?.jenis_instansi ?? "";
        const hubunganBidang = k?.hubungan_bidang ?? "";
        const tingkatPendidikanSesuai =
          k?.tingkat_pendidikan_sesuai ?? "";

        const incomplete =
          !statusLulus ||
          namaPerusahaan.trim() === "" ||
          jenisInstansi.trim() === "";

        const isDupEmail =
          !!a.email &&
          (emailCount.get(a.email.toLowerCase() || "") ?? 0) > 1;

        return {
          nim: a.nim,
          nama: a.nama_lengkap ?? "",
          programStudi: a.program_studi ?? "-",
          tahunLulus: a.tahun_lulus ?? null,
          email: a.email ?? null,

          statusLulus,

          namaPerusahaan,
          jenisInstansi,
          hubunganBidang,
          tingkatPendidikanSesuai,

          isIncomplete: incomplete,
          isDuplicateEmail: isDupEmail,
        };
      });

      setRows(merged);
    } catch (err: any) {
      console.error("Unexpected error:", err);
      setErrorMsg(
        "Terjadi kesalahan saat memuat data: " +
          (err?.message ?? "Unknown error")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // pertama kali: load preview mentah + data bersih (kalau sudah ada)
    loadRawPreview();
    loadCleanData();
  }, []);

  // -----------------------------
  // FILTERING DATA BERSIH
  // -----------------------------
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    return rows.filter((r) => {
      if (filterProdi !== "ALL" && r.programStudi !== filterProdi) {
        return false;
      }
      if (
        filterTahun !== "ALL" &&
        String(r.tahunLulus ?? "") !== filterTahun
      ) {
        return false;
      }

      if (filterKelengkapan === "ONLY_INCOMPLETE" && !r.isIncomplete)
        return false;
      if (filterKelengkapan === "ONLY_COMPLETE" && r.isIncomplete)
        return false;

      if (filterDuplikat === "ONLY_DUP" && !r.isDuplicateEmail)
        return false;
      if (filterDuplikat === "ONLY_UNIQ" && r.isDuplicateEmail)
        return false;

      if (!q) return true;

      const haystack = (
        r.nim +
        " " +
        r.nama +
        " " +
        r.programStudi +
        " " +
        (r.email ?? "")
      ).toLowerCase();

      return haystack.includes(q);
    });
  }, [
    rows,
    search,
    filterKelengkapan,
    filterDuplikat,
    filterProdi,
    filterTahun,
  ]);

  // -----------------------------
  // EDIT INLINE & SIMPAN PEKERJAAN
  // -----------------------------
  const updateRowLocal = (nim: string, patch: Partial<CleanRow>) => {
    setRows((prev) =>
      prev.map((r) => (r.nim === nim ? { ...r, ...patch } : r))
    );
  };

  const handleSaveRow = async (row: CleanRow) => {
    const payload: PekerjaanRow = {
      nim: row.nim,
      nama_perusahaan:
        row.namaPerusahaan.trim() === ""
          ? null
          : row.namaPerusahaan.trim(),
      jenis_instansi:
        row.jenisInstansi.trim() === ""
          ? null
          : row.jenisInstansi.trim(),
      hubungan_bidang:
        row.hubunganBidang.trim() === ""
          ? null
          : row.hubunganBidang.trim(),
      tingkat_pendidikan_sesuai:
        row.tingkatPendidikanSesuai.trim() === ""
          ? null
          : row.tingkatPendidikanSesuai.trim(),
    };

    try {
      const { data: existing, error: selErr } = await supabase
        .from("pekerjaan")
        .select("nim")
        .eq("nim", row.nim)
        .maybeSingle();

      if (selErr && selErr.code !== "PGRST116") {
        console.error("Error cek pekerjaan:", selErr);
        alert("Gagal menyimpan: " + selErr.message);
        return;
      }

      if (existing) {
        const { error: updErr } = await supabase
          .from("pekerjaan")
          .update(payload)
          .eq("nim", row.nim);

        if (updErr) {
          console.error("Error update pekerjaan:", updErr);
          alert("Gagal update data pekerjaan: " + updErr.message);
          return;
        }
      } else {
        const { error: insErr } = await supabase
          .from("pekerjaan")
          .insert(payload);

        if (insErr) {
          console.error("Error insert pekerjaan:", insErr);
          alert("Gagal insert data pekerjaan: " + insErr.message);
          return;
        }
      }

      const incomplete =
        !row.statusLulus ||
        row.namaPerusahaan.trim() === "" ||
        row.jenisInstansi.trim() === "";

      updateRowLocal(row.nim, { isIncomplete: incomplete });

      alert("Data pekerjaan berhasil disimpan.");
    } catch (err: any) {
      console.error("Unexpected save error:", err);
      alert(
        "Terjadi kesalahan saat menyimpan: " +
          (err?.message ?? "Unknown error")
      );
    }
  };

  // -----------------------------
  // PUBLISH KE DASHBOARD PRODI
  // -----------------------------
  const handlePublishToProdi = async () => {
    if (filteredRows.length === 0) {
      alert("Tidak ada data pada filter ini untuk dipublish.");
      return;
    }

    const ok = confirm(
      `Tandai ${filteredRows.length} alumni pada filter ini sebagai target_tracer (ditampilkan di dashboard prodi)?`
    );
    if (!ok) return;

    setPublishing(true);
    try {
      const nims = filteredRows.map((r) => r.nim);

      const { error } = await supabase
        .from("alumni")
        .update({ target_tracer: true })
        .in("nim", nims);

      if (error) {
        console.error("Error publish:", error);
        alert("Gagal publish ke dashboard prodi: " + error.message);
        return;
      }

      alert("Berhasil publish ke dashboard prodi.");
      loadCleanData();
    } catch (err: any) {
      console.error("Unexpected publish error:", err);
      alert(
        "Terjadi kesalahan saat publish: " +
          (err?.message ?? "Unknown error")
      );
    } finally {
      setPublishing(false);
    }
  };

  // -----------------------------
  // RENDER
  // -----------------------------
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <header>
        <h1 className="text-xl font-semibold text-slate-900">
          Pengelolaan &amp; Pembersihan Data
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Setelah respon terkumpul, gunakan halaman ini untuk me-review
          jawaban tracer per alumni, mengecek data ganda / tidak lengkap,
          dan melengkapi informasi pekerjaan (instansi, jabatan, dsb).
          Data mentah berasal dari{" "}
          <span className="font-semibold">tracer_form_raw</span>, lalu
          di-ETL ke <span className="font-semibold">alumni</span>,{" "}
          <span className="font-semibold">tracer_study</span>, dan{" "}
          <span className="font-semibold">pekerjaan</span>.
        </p>
      </header>

      {/* ERROR BANNER */}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* IMPORT CSV */}
      <section className="bg-white rounded-2xl shadow p-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-2">
          Import Data Mentah (CSV Form Lulusan)
        </h2>
        <p className="text-xs text-slate-600 mb-3">
          Upload file CSV yang diexport dari Excel/Google Sheet. File ini
          akan di-insert ke tabel{" "}
          <span className="font-semibold">tracer_form_raw</span>. Setelah
          itu jalankan script ETL di SQL Editor (raw → alumni,
          tracer_study, pekerjaan), lalu klik{" "}
          <span className="font-semibold">Refresh Data</span>.
        </p>

        <div className="flex items-center gap-3">
          <input
            type="file"
            accept=".csv"
            onChange={handleCsvFileChange}
            disabled={uploadingCsv}
            className="text-xs"
          />
          {uploadingCsv && (
            <span className="text-xs text-slate-600">
              Meng-upload &amp; memproses CSV…
            </span>
          )}
        </div>
      </section>

      {/* PREVIEW DATA MENTAH */}
      <section className="bg-white rounded-2xl shadow p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Preview Data Mentah (tabel tracer_form_raw)
          </h2>
          <p className="text-xs text-slate-500">
            Menampilkan maksimal {rawPreview.length} baris pertama dari
            tracer_form_raw.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-[900px] text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Submission ID
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  NIM
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Nama
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Prodi (raw)
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Tahun Lulus (raw)
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Status Setelah Lulus
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Nama Perusahaan (raw)
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Hubungan Bidang (raw)
                </th>
                <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                  Pendidikan Sesuai (raw)
                </th>
              </tr>
            </thead>
            <tbody>
              {rawPreview.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-3 py-4 text-center text-slate-500"
                  >
                    Belum ada data mentah di tracer_form_raw.
                  </td>
                </tr>
              ) : (
                rawPreview.map((r) => (
                  <tr key={r.submission_id} className="border-b">
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.submission_id}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.nim ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.nama_lengkap ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.program_studi_raw ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.tahun_lulus_raw ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.status_setelah_lulus ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.nama_perusahaan ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.hubungan_bidang_raw ?? "-"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                      {r.pendidikan_sesuai_raw ?? "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* FILTER BAR & GRID DATA BERSIH */}
      <section className="bg-white rounded-2xl shadow p-4">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="flex-1 min-w-[240px]">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cari NIM / Nama / Email
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="contoh: 4152201 / Andi / @gmail.com"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kelengkapan
              </label>
              <select
                value={filterKelengkapan}
                onChange={(e) =>
                  setFilterKelengkapan(
                    e.target.value as FilterKelengkapan
                  )
                }
                className="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">Semua</option>
                <option value="ONLY_INCOMPLETE">
                  Hanya data tidak lengkap
                </option>
                <option value="ONLY_COMPLETE">
                  Hanya data sudah lengkap
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Duplikasi Email
              </label>
              <select
                value={filterDuplikat}
                onChange={(e) =>
                  setFilterDuplikat(e.target.value as FilterDuplikat)
                }
                className="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">Semua</option>
                <option value="ONLY_DUP">Hanya email duplikat</option>
                <option value="ONLY_UNIQ">Hanya email unik</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Program Studi
              </label>
              <select
                value={filterProdi}
                onChange={(e) => setFilterProdi(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">Semua Prodi</option>
                {prodiOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tahun Lulus
              </label>
              <select
                value={filterTahun}
                onChange={(e) => setFilterTahun(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">Semua tahun</option>
                {tahunOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={loadCleanData}
                className="inline-flex items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-blue-700 active:scale-[0.98]"
              >
                {loading ? "Loading…" : "Refresh Data"}
              </button>

              <button
                type="button"
                onClick={handlePublishToProdi}
                disabled={publishing || filteredRows.length === 0}
                className="inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                {publishing
                  ? "Publish..."
                  : "Publish ke Dashboard Prodi"}
              </button>
            </div>
          </div>
        </div>

        {/* GRID DATA TRACER (CLEANING) */}
        <div className="mt-5 bg-white rounded-2xl">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Grid Data Tracer (Cleaning)
            </h2>
            <p className="text-xs text-slate-500">
              Menampilkan {filteredRows.length} dari {rows.length} alumni
              pada filter aktif.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-[1000px] text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    NIM
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Nama
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Prodi
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Tahun
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Status Lulus
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Email
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Nama Perusahaan
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Jenis Instansi
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Hubungan Bidang
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Tingkat Pendidikan Sesuai
                  </th>
                  <th className="px-3 py-2 border-b text-left font-semibold text-slate-900">
                    Flag
                  </th>
                  <th className="px-3 py-2 border-b text-center font-semibold text-slate-900">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-3 py-4 text-center text-slate-500"
                    >
                      Tidak ada data pada filter ini. Pastikan Anda sudah
                      menjalankan ETL dari tracer_form_raw ke alumni /
                      tracer_study / pekerjaan, lalu klik Refresh Data.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r, idx) => (
                    <tr
                      key={r.nim}
                      className={
                        idx % 2 === 1
                          ? "bg-slate-50 border-b"
                          : "bg-white border-b"
                      }
                    >
                      <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                        {r.nim}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                        {r.nama}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                        {r.programStudi}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                        {r.tahunLulus ?? "-"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                        {r.statusLulus ?? "-"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-900">
                        {r.email ?? "-"}
                      </td>

                      {/* editable: nama perusahaan */}
                      <td className="px-3 py-2 min-w-[160px]">
                        <input
                          type="text"
                          value={r.namaPerusahaan}
                          onChange={(e) =>
                            updateRowLocal(r.nim, {
                              namaPerusahaan: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </td>

                      {/* editable: jenis instansi */}
                      <td className="px-3 py-2">
                        <select
                          value={r.jenisInstansi}
                          onChange={(e) =>
                            updateRowLocal(r.nim, {
                              jenisInstansi: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">Belum diatur</option>
                          <option value="BUMN">BUMN</option>
                          <option value="Swasta">Swasta</option>
                          <option value="Pemerintah">Pemerintah</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </td>

                      {/* editable: hubungan bidang */}
                      <td className="px-3 py-2">
                        <select
                          value={r.hubunganBidang}
                          onChange={(e) =>
                            updateRowLocal(r.nim, {
                              hubunganBidang: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">Belum diatur</option>
                          <option value="Sesuai">Sesuai</option>
                          <option value="Tidak Sesuai">Tidak Sesuai</option>
                        </select>
                      </td>

                      {/* editable: tingkat pendidikan sesuai */}
                      <td className="px-3 py-2">
                        <select
                          value={r.tingkatPendidikanSesuai}
                          onChange={(e) =>
                            updateRowLocal(r.nim, {
                              tingkatPendidikanSesuai: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">Belum diatur</option>
                          <option value="Sesuai">Sesuai</option>
                          <option value="Tidak Sesuai">Tidak Sesuai</option>
                        </select>
                      </td>

                      {/* flags */}
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1">
                          {r.isIncomplete && (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              Tidak lengkap
                            </span>
                          )}
                          {r.isDuplicateEmail && (
                            <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                              Email duplikat
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleSaveRow(r)}
                          className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white shadow hover:bg-blue-700 active:scale-[0.97]"
                        >
                          Simpan
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            *Grid ini dipakai untuk proses cleaning setelah ETL. Setelah
            data dirasa rapi, klik{" "}
            <span className="font-semibold">Publish ke Dashboard Prodi</span>{" "}
            agar prodi hanya melihat data tracer yang sudah siap.
          </p>
        </div>
      </section>
    </div>
  );
}
