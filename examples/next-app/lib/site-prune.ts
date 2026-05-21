import { MemorySitePruneAdapter } from "site-prune/adapters/memory";
import { SupabaseSitePruneAdapter } from "site-prune/adapters/supabase";
import { createClient } from "@supabase/supabase-js";

const globalForSitePrune = globalThis as typeof globalThis & {
  sitePruneMemoryAdapter?: MemorySitePruneAdapter;
};

function createAdapter() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseKey) {
    return new SupabaseSitePruneAdapter(createClient(supabaseUrl, supabaseKey));
  }

  globalForSitePrune.sitePruneMemoryAdapter ??= new MemorySitePruneAdapter();
  return globalForSitePrune.sitePruneMemoryAdapter;
}

export const sitePruneAdapter = createAdapter();
