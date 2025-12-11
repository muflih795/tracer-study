import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function GET() {
  // Jenis Instansi
  const instansi = await supabase
    .from("pekerjaan")
    .select("jenis_instansi, count:count(*)")
    .group("jenis_instansi");

  // Hubungan Bidang (Sesuai / Tidak)
  const sesuai = await supabase
    .from("pekerjaan")
    .select("hubungan_bidang, count:count(*)")
    .group("hubungan_bidang");

  // Rata-rata gaji pokok
  const rata = await supabase
    .from("pekerjaan")
    .select("avg:gaji_pokok");

  return NextResponse.json({
    instansi: instansi.data ?? [],
    sesuai: sesuai.data ?? [],
    rataGaji: rata.data?.[0]?.avg ?? 0,
  });
}
