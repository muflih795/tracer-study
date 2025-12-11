import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { resend } from "@/lib/resendClient";

// fungsi cek waktu sekarang
function nowIso() {
  return new Date().toISOString();
}

export async function GET() {

  // 1. Ambil kampanye yang due (waktunya sudah lewat)
  const { data: due, error } = await supabaseAdmin
    .from("kampanye_tracer")
    .select("*")
    .lte("jadwal_kirim", nowIso())
    .eq("sudah_dikirim", false);

  if (error) return NextResponse.json({ error }, { status: 500 });
  if (!due || due.length === 0)
    return NextResponse.json({ ok: true, message: "Tidak ada kampanye due" });

  for (const kampanye of due) {
    // 2. Ambil alumni target berdasarkan prodi + tahun
    const { data: alumni } = await supabaseAdmin
      .from("alumni")
      .select("nama_lengkap, email, program_studi, tahun_lulus")
      .eq("program_studi", kampanye.program_studi_id)
      .gte("tahun_lulus", kampanye.tahun_lulus_min)
      .lte("tahun_lulus", kampanye.tahun_lulus_max)
      .not("email", "is", null);

    // 3. Kirim email ke alumni target
    for (const a of alumni ?? []) {
      if (!a.email) continue;

      await resend.emails.send({
        from: "Tracer Study <no-reply@kampus.ac.id>",
        to: a.email,
        subject: kampanye.nama_kampanye,
        html: `
          <p>Halo ${a.nama_lengkap},</p>
          <p>Silakan isi tracer study:</p>
          <p><a href="${kampanye.link_form}">${kampanye.link_form}</a></p>
        `,
      });
    }

    // 4. Update flag sudah dikirim
    await supabaseAdmin
      .from("kampanye_tracer")
      .update({ sudah_dikirim: true })
      .eq("id", kampanye.id);
  }

  return NextResponse.json({ ok: true, sent: due.length });
}
