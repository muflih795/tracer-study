import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export async function GET() {
  // Per Program Studi
  const perProdi = await supabase
    .from("alumni")
    .select("program_studi, count:count(*)")
    .group("program_studi");

  // Per Tahun Lulus
  const perTahun = await supabase
    .from("alumni")
    .select("tahun_lulus, count:count(*)")
    .group("tahun_lulus");

  // Gender
  const gender = await supabase
    .from("alumni")
    .select("jenis_kelamin, count:count(*)")
    .group("jenis_kelamin");

  // Lokasi Kampus
  const lokasi = await supabase
    .from("alumni")
    .select("lokasi_kampus, count:count(*)")
    .group("lokasi_kampus");

  return NextResponse.json({
    perProdi: perProdi.data ?? [],
    perTahun: perTahun.data ?? [],
    gender: gender.data ?? [],
    lokasi: lokasi.data ?? [],
  });
}
