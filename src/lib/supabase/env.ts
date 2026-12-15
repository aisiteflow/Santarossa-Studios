export function getSupabaseEnv() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://gxwyxgqhrbkavlmpboqa.supabase.co";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "sb_publishable_-wey2INTk0nlZY33HFuysg_15OpdJ4Z";

  return {
    url,
    publishableKey,
  };
}
