// app/components/TabVerifikasiAkun.tsx
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Row = {
  id: string;
  email: string;
  role: string | null;
  sudah_diverifikasi: boolean;
  nama_prodi: string | null;
};

export default function TabVerifikasiAkun() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("profiles")
        .select(
          `
          id,
          nama_lengkap,
          role,
          sudah_diverifikasi,
          program_studi:program_studi_id (
            nama_program
          )
        `
        )
        .order("nama_lengkap", { ascending: true });

      if (error) {
        console.error(error);
        setLoading(false);
        return;
      }

      const mapped: Row[] =
        data?.map((p: any) => ({
          id: p.id,
          email: p.nama_lengkap ?? "",
          role: p.role ?? "alumni",
          sudah_diverifikasi: !!p.sudah_diverifikasi,
          nama_prodi: p.program_studi?.nama_program ?? null,
        })) ?? [];

      setRows(mapped);
      setLoading(false);
    };

    load();
  }, []);

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">
        Verifikasi Akun & Role Prodi
      </h2>
      <p className="text-sm text-slate-600">
        Halaman ini untuk mengatur role (admin, admin_prodi, alumni),
        status verifikasi, dan program studi akun. (Logika update / tombol
        aksi bisa kamu lengkapi sesuai kebutuhan.)
      </p>

      <div className="bg-white rounded-2xl shadow border overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">
                Email / Nama
              </th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">
                Role
              </th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">
                Program Studi
              </th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">
                Status
              </th>
              <th className="px-4 py-2 text-center text-xs font-semibold text-slate-600">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-4 text-center text-slate-500">
                  Memuat data akun...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-4 text-center text-slate-500">
                  Belum ada data akun.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-t last:border-b-0">
                  <td className="px-4 py-2">{r.email}</td>
                  <td className="px-4 py-2">{r.role}</td>
                  <td className="px-4 py-2">
                    {r.nama_prodi ?? <span className="text-xs text-red-500">Belum di-set</span>}
                  </td>
                  <td className="px-4 py-2">
                    {r.sudah_diverifikasi ? (
                      <span className="inline-flex text-[11px] px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        Terverifikasi
                      </span>
                    ) : (
                      <span className="inline-flex text-[11px] px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                        Belum verifikasi
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <button className="text-xs px-3 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
