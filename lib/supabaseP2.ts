// lib/supabaseP2.ts (project form/respon)
import { createClient } from "@supabase/supabase-js";

export const supabaseP2 = createClient(
  process.env.NEXT_PUBLIC_P2_URL!,
  process.env.P2_SERVICE_ROLE_KEY!
);
