// app/components/TabKampanye.tsx
"use client";

import { useEffect, useState, FormEvent } from "react";
import { supabase } from "@/lib/supabaseClient";

type ProgramStudi = {
  id: number;
  jenjang: string | null;
  nama_program: string;
};

type KampanyeRow = {
  id: string;
  nama_kampanye: string;
  tahun_periode: number | null;
  program_studi_id: number | null;
  tahun_lulus_min: number | null;
  tahun_lulus_max: number | null;
  link_form: string | null;
  jadwal_kirim: string | null;
  jadwal_reminder1: string | null;
  jadwal_reminder2: string | null;
  created_at: string | null;
};

export default function TabKampanye() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [prodiList, setProdiList] = useState<ProgramStudi[]>([]);
  const [kampanyeList, setKampanyeList] = useState<KampanyeRow[]>([]);

  // state form
  const [namaKampanye, setNamaKampanye] = useState("");
  const [tahunPeriode, setTahunPeriode] = useState("");
  const [targetProdiId, setTargetProdiId] = useState<"ALL" | string>("ALL");
  const [tahunMin, setTahunMin] = useState("");
  const [tahunMax, setTahunMax] = useState("");
  const [linkForm, setLinkForm] = useState("");
  const [jadwalKirim, setJadwalKirim] = useState("");
  const [reminder1, setReminder1] = useState("");
  const [reminder2, setReminder2] = useState("");

  // ==== LOAD DATA =======================================================
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErrorMsg("");

      const { data: prodiData, error: prodiError } = await supabase
        .from("program_studi")
        .select("id, jenjang, nama_program")
        .order("nomor_urut", { ascending: true });

      if (prodiError) {
        console.error("Error load prodi:", prodiError);
        setErrorMsg("Gagal memuat data kampanye.");
        setLoading(false);
        return;
      }

      setProdiList(prodiData ?? []);

      const { data: kampanyeData, error: kampanyeError } = await supabase
        .from("kampanye_tracer")
        .select(
          `
          id,
          nama_kampanye,
          tahun_periode,
          program_studi_id,
          tahun_lulus_min,
          tahun_lulus_max,
          link_form,
          jadwal_kirim,
          jadwal_reminder1,
          jadwal_reminder2,
          created_at
        `
        )
        .order("created_at", { ascending: false });

      if (kampanyeError) {
        console.error("Error load kampanye:", kampanyeError);
        setErrorMsg("Gagal memuat data kampanye.");
        setLoading(false);
        return;
      }

      setKampanyeList(kampanyeData ?? []);
      setLoading(false);
    };

    load();
  }, []);

  // ==== SUBMIT ==========================================================
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!namaKampanye.trim() || !linkForm.trim() || !jadwalKirim.trim()) {
      setErrorMsg(
        "Nama kampanye, link form, dan jadwal pengiriman pertama wajib diisi."
      );
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("kampanye_tracer")
        .insert({
          nama_kampanye: namaKampanye.trim(),
          tahun_periode: tahunPeriode ? Number(tahunPeriode) : null,
          program_studi_id:
            targetProdiId === "ALL" ? null : Number(targetProdiId),
          tahun_lulus_min: tahunMin ? Number(tahunMin) : null,
          tahun_lulus_max: tahunMax ? Number(tahunMax) : null,
          link_form: linkForm.trim(),
          jadwal_kirim: jadwalKirim || null,
          jadwal_reminder1: reminder1 || null,
          jadwal_reminder2: reminder2 || null,
        })
        .select("*")
        .single();

      if (error) {
        console.error("Supabase insert error:", error);
        setErrorMsg("Gagal menyimpan kampanye: " + error.message);
        return;
      }

      setKampanyeList((prev) => [data as KampanyeRow, ...prev]);

      // reset form
      setNamaKampanye("");
      setTahunPeriode("");
      setTargetProdiId("ALL");
      setTahunMin("");
      setTahunMax("");
      setLinkForm("");
      setJadwalKirim("");
      setReminder1("");
      setReminder2("");
    } catch (err: any) {
      console.error("Unexpected error:", err);
      setErrorMsg(
        "Gagal menyimpan kampanye: " + (err?.message ?? "Unknown error")
      );
    } finally {
      setSaving(false);
    }
  };

  const findProdiName = (id: number | null) => {
    if (!id) return "Semua Prodi";
    const p = prodiList.find((x) => x.id === id);
    if (!p) return `Prodi #${id}`;
    return `${p.jenjang ?? ""} ${p.nama_program}`.trim();
  };

  // ======================================================================
  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* FORM BATCH BARU */}
      <section className="bg-white rounded-2xl shadow p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">
          Buat Batch Kampanye Baru
        </h2>
        <p className="text-sm text-slate-600 mb-4">
          Halaman ini digunakan untuk mengelola undangan tracer study per
          periode dan per program studi.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Baris 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Nama Kampanye<span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: Tracer alumni Teknik Informatika 2025"
                value={namaKampanye}
                onChange={(e) => setNamaKampanye(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Tahun Periode Tracer
              </label>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="2025"
                value={tahunPeriode}
                onChange={(e) => setTahunPeriode(e.target.value)}
              />
            </div>
          </div>

          {/* Baris 2 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Target Program Studi
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={targetProdiId}
                onChange={(e) => setTargetProdiId(e.target.value)}
              >
                <option value="ALL">Semua Prodi</option>
                {prodiList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.jenjang} {p.nama_program}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Tahun Lulus (Min)
              </label>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: 2021"
                value={tahunMin}
                onChange={(e) => setTahunMin(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Tahun Lulus (Max)
              </label>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: 2023"
                value={tahunMax}
                onChange={(e) => setTahunMax(e.target.value)}
              />
            </div>
          </div>

          {/* Link form */}
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Link Form Tracer Study<span className="text-red-500">*</span>
            </label>
            <input
              type="url"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://forms.gle/... atau link form internal"
              value={linkForm}
              onChange={(e) => setLinkForm(e.target.value)}
            />
          </div>

          {/* Jadwal & reminder */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Jadwal Pengiriman Pertama
                <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={jadwalKirim}
                onChange={(e) => setJadwalKirim(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Reminder ke-1 (Opsional)
              </label>
              <input
                type="datetime-local"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={reminder1}
                onChange={(e) => setReminder1(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-1">
                Reminder ke-2 (Opsional)
              </label>
              <input
                type="datetime-local"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={reminder2}
                onChange={(e) => setReminder2(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <p className="text-xs text-slate-600 max-w-xl">
              Catatan: sistem ini menyimpan jadwal & konfigurasi batch.
              Pengiriman email/WA bisa dilakukan manual menggunakan template
              pesan kampanye.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Kampanye"}
            </button>
          </div>
        </form>
      </section>

      {/* DAFTAR KAMPANYE */}
      <section className="bg-white rounded-2xl shadow p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-2">
          Daftar Kampanye Tracer Study
        </h2>
        <p className="text-sm text-slate-600 mb-4">
          Placeholder daftar kampanye. Nanti bisa dihubungkan dengan modul
          pengiriman email / WA blast.
        </p>

        {loading ? (
          <p className="text-sm text-slate-600">Memuat kampanye...</p>
        ) : kampanyeList.length === 0 ? (
          <p className="text-sm text-slate-600">
            Belum ada kampanye. Buat kampanye baru menggunakan form di atas.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">
                    Nama Kampanye
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">
                    Periode
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">
                    Target Prodi
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">
                    Rentang Tahun Lulus
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">
                    Jadwal Kirim
                  </th>
                </tr>
              </thead>
              <tbody>
                {kampanyeList.map((k) => (
                  <tr key={k.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-slate-900">
                      {k.nama_kampanye}
                    </td>
                    <td className="px-3 py-2 text-slate-900">
                      {k.tahun_periode ?? "-"}
                    </td>
                    <td className="px-3 py-2 text-slate-900">
                      {findProdiName(k.program_studi_id)}
                    </td>
                    <td className="px-3 py-2 text-slate-900">
                      {k.tahun_lulus_min && k.tahun_lulus_max
                        ? `${k.tahun_lulus_min} - ${k.tahun_lulus_max}`
                        : "-"}
                    </td>
                    <td className="px-3 py-2 text-slate-900">
                      {k.jadwal_kirim
                        ? new Date(k.jadwal_kirim).toLocaleString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
