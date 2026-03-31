import { createClient } from "@supabase/supabase-js";

import { supabaseUrl } from "./config";

function getServiceRoleKey() {
  const value = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!value) {
    throw new Error("Missing env.SUPABASE_SERVICE_ROLE_KEY");
  }

  return value;
}

export function createAdminClient() {
  return createClient(supabaseUrl, getServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
