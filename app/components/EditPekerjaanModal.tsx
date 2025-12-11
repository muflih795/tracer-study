// app/components/EditPekerjaanModal.tsx
"use client";

import { useState, FormEvent } from "react";
import { supabase } from "@/lib/supabaseClient";
import type { DashboardAlumni } from "./DashboardProdiClient";

type Props = {
  alumni: DashboardAlumni;
  onClose: () => void;
  onSaved: () => void;
};

const JENIS_INSTANSI_OPTIONS = [
  { value: "", label: "Belum diatur" },
  { value: "Swasta", label: "Swasta" },
  { value: "BUMN", label: "BUMN" },
  { value: "Pemerintah", label: "Instansi Pemerintah" },
];

export default function EditPekerjaanModal({
  alumni,
  onClose,
  onSaved,
}: Props) {
  const [namaPerusahaan, setNamaPerusahaan] = useState("");
  const [jenisInstansi, setJenisInstansi] = useState(
    alumni.jenisInstansi ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSaving(true);

    try {
      // 1. cek dulu apakah sudah ada data pekerjaan untuk NIM ini
      const { data: existing, error: fetchError } = await supabase
        .from("pekerjaan")
        .select("nim")
        .eq("nim", alumni.nim)
        .maybeSingle();

      if (fetchError) {
        console.error("Fetch pekerjaan error:", fetchError);
        setErrorMsg(
          "Gagal membaca data pekerjaan: " + fetchError.message
        );
        setSaving(false);
        return;
      }

      const payload = {
        nama_perusahaan: namaPerusahaan || null,
        jenis_instansi: jenisInstansi || null,
      };

      let errorSave = null;

      if (existing) {
        // 2a. sudah ada → UPDATE
        const { error } = await supabase
          .from("pekerjaan")
          .update(payload)
          .eq("nim", alumni.nim);

        errorSave = error ?? null;
      } else {
        // 2b. belum ada → INSERT
        const { error } = await supabase.from("pekerjaan").insert({
          nim: alumni.nim,
          ...payload,
        });

        errorSave = error ?? null;
      }

      if (errorSave) {
        console.error("Save pekerjaan error:", errorSave);
        setErrorMsg("Gagal menyimpan data pekerjaan: " + errorSave.message);
        setSaving(false);
        return;
      }

      // Berhasil
      onSaved(); // reload list di TabDataAlumni
      onClose();
    } catch (err: any) {
      console.error("Unexpected error:", err);
      setErrorMsg(
        "Gagal menyimpan data pekerjaan: " + (err?.message ?? "Unknown error")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        {/* HEADER */}
        <div className="border-b px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Edit Data Pekerjaan
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            NIM {alumni.nim} · {alumni.nama}
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {errorMsg && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Nama Perusahaan
            </label>
            <input
              type="text"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Contoh: PT Nusantara Tech"
              value={namaPerusahaan}
              onChange={(e) => setNamaPerusahaan(e.target.value)}
              disabled={saving}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Jenis Instansi
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={jenisInstansi}
              onChange={(e) => setJenisInstansi(e.target.value)}
              disabled={saving}
            >
              {JENIS_INSTANSI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Biarkan &quot;Belum diatur&quot; kalau belum yakin BUMN / Swasta.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
