import { requireMaster } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { UsersTable } from "@/components/admin/users-table";
import type { AppUser } from "@/lib/types";

export default async function UsersPage() {
  const master = await requireMaster();
  const admin = createAdminClient();
  const { data } = await admin
    .from("users")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Gestión de usuarios</h1>
        <p className="text-sm text-muted-foreground">
          Asigna o revoca permisos de administrador. Solo el Usuario Maestro tiene acceso aquí.
        </p>
      </div>
      <UsersTable users={(data ?? []) as AppUser[]} masterId={master.id} />
    </div>
  );
}
