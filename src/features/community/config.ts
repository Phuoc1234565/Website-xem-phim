import "server-only";
import { supabaseConfig } from "@/lib/supabase/config";

export function communityEnabled() {
  return process.env.COMMUNITY_ENABLED === "true" &&
    process.env.EDITORIAL_ENABLED === "true" &&
    !!process.env.EDITORIAL_GATEWAY && !!supabaseConfig();
}
