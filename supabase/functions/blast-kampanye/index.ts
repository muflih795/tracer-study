// @ts-nocheck

// supabase/functions/blast-kampanye/index.ts
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.48.0";

// ==== AMBIL ENV DARI SUPABASE SECRETS ===========================
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

// OPTIONAL: kalau kamu punya webhook / API untuk kirim email,
// misalnya pakai Resend / Mailgun / Make.com / Zapier, dsb.
const EMAIL_WEBHOOK_URL = Deno.env.get("EMAIL_WEBHOOK_URL") ?? "";

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("SUPABASE_URL atau SERVICE_ROLE_KEY belum diset di secrets.");
}

const supabase = createClient(SUPABASE_URL!, SERVICE_ROLE_KEY!);

// ==== HELPER KIRIM EMAIL ========================================
// Sekarang cuma contoh, kamu bisa ganti dengan provider email yang kamu pakai
async function sendEmail(to: string, subject: string, body: string) {
  if (!EMAIL_WEBHOOK_URL) {
    // Sementara cuma log aja
    console.log("[DEBUG] Harusnya kirim email ke:", to);
    console.log("Subjek:", subject);
    console.log("Isi:", body);
    return;
  }

  await fetch(EMAIL_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, subject, body }),
  });
}

// ==== TIPE DATA SEDERHANA =======================================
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
};

type AlumniRow = {
  id?: string;
  nim?: string;
  nama_lengkap?: string;
  email: string | null;
  program_studi_id?: number | null;
  tahun_lulus?: number | null;
};

// ==== HANDLER EDGE FUNCTION =====================================
serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Use POST dengan body { kampanye_id }" }),
        { status: 405, headers: { "Content-Type": "application/json" } },
      );
    }

    const body = await req.json().catch(() => ({}));
    const kampanyeId = body.kampanye_id as string | undefined;

    if (!kampanyeId) {
      return new Response(
        JSON.stringify({ error: "kampanye_id wajib dikirim di body" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // 1) Ambil detail kampanye
    const { data: kampanye, error: kampanyeError } = await supabase
      .from("kampanye_tracer")
      .select(
        `id,
         nama_kampanye,
         tahun_periode,
         program_studi_id,
         tahun_lulus_min,
         tahun_lulus_max,
         link_form,
         jadwal_kirim,
         jadwal_reminder1,
         jadwal_reminder2`,
      )
      .eq("id", kampanyeId)
      .single<KampanyeRow>();

    if (kampanyeError || !kampanye) {
      console.error("Error ambil kampanye:", kampanyeError);
      return new Response(
        JSON.stringify({ error: "Kampanye tidak ditemukan" }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    console.log("Menjalankan kampanye:", kampanye.nama_kampanye);

    // 2) Build filter untuk alumni
    let alumniQuery = supabase.from("alumni")
      // GANTI 'email' dengan kolom email di tabel kamu kalau beda namanya
      .select("id, nim, nama_lengkap, email, program_studi_id, tahun_lulus")
      .not("email", "is", null) as any;

    // filter program studi (kalau diisi)
    if (kampanye.program_studi_id) {
      alumniQuery = alumniQuery.eq(
        "program_studi_id",
        kampanye.program_studi_id,
      );
    }

    // filter tahun lulus min / max
    if (kampanye.tahun_lulus_min) {
      alumniQuery = alumniQuery.gte("tahun_lulus", kampanye.tahun_lulus_min);
    }
    if (kampanye.tahun_lulus_max) {
      alumniQuery = alumniQuery.lte("tahun_lulus", kampanye.tahun_lulus_max);
    }

    const { data: alumniList, error: alumniError } = await alumniQuery;

    if (alumniError) {
      console.error("Error ambil alumni:", alumniError);
      return new Response(
        JSON.stringify({ error: "Gagal mengambil data alumni" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const recipients = (alumniList ?? []).filter(
      (a: AlumniRow) => !!a.email,
    ) as AlumniRow[];

    console.log("Total penerima:", recipients.length);

    if (recipients.length === 0) {
      return new Response(
        JSON.stringify({
          message: "Tidak ada alumni yang cocok dengan filter kampanye.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    // 3) Kirim email satu per satu (atau bisa di-batch)
    const subject = kampanye.nama_kampanye;
    const link = kampanye.link_form ?? "#";

    const bodyText =
      `Yth. Alumni,\n\nMohon kesediaannya untuk mengisi tracer study melalui link berikut:\n${link}\n\nTerima kasih.\n\n--\nTracer Study Mercu Buana`;

    for (const alumni of recipients) {
      await sendEmail(alumni.email!, subject, bodyText);
    }

    return new Response(
      JSON.stringify({
        message: "Blast kampanye selesai.",
        kampanye_id: kampanye.id,
        total_penerima: recipients.length,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Unhandled error di blast-kampanye:", err);
    return new Response(
      JSON.stringify({ error: "Internal error", detail: String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
