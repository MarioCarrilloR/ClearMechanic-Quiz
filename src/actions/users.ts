"use server";

import { revalidatePath } from "next/cache";
import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types";

/** Master-only: change a user's role. Master role cannot be reassigned here. */
export async function setUserRole(userId: string, role: UserRole): Promise<void> {
  const master = await requireMaster();
  if (userId === master.id) throw new Error("No puedes cambiar tu propio rol de maestro.");
  if (role === "master") throw new Error("El rol maestro no se puede asignar.");

  const admin = createAdminClient();
  const { error } = await admin.from("users").update({ role }).eq("id", userId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/users");
}

/** Master-only: revoke or restore a user's access. */
export async function setUserRevoked(userId: string, revoked: boolean): Promise<void> {
  const master = await requireMaster();
  if (userId === master.id) throw new Error("No puedes revocar tu propio acceso.");

  const admin = createAdminClient();
  const { error } = await admin.from("users").update({ revoked }).eq("id", userId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/users");
}
