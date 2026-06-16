import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/lib/types";

/** Returns the current app user profile, or null if not signed in. */
export async function getCurrentUser(): Promise<AppUser | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("users").select("*").eq("id", user.id).single();
  return (data as AppUser) ?? null;
}

/** Requires an admin/master user; redirects to /login otherwise. */
export async function requireAdmin(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user || user.revoked || (user.role !== "admin" && user.role !== "master")) {
    redirect("/login?error=forbidden");
  }
  return user;
}

/** Requires the master user; redirects otherwise. */
export async function requireMaster(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user || user.revoked || user.role !== "master") {
    redirect("/admin");
  }
  return user;
}
