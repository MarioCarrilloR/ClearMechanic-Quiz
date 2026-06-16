import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const isMaster = user.role === "master";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-card">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link href="/admin">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:block">
              {user.email}
              <span className="ml-2 rounded bg-secondary px-2 py-0.5 text-xs uppercase">
                {user.role}
              </span>
            </span>
            <form action={signOut}>
              <Button variant="outline" size="sm" type="submit">
                Salir
              </Button>
            </form>
          </div>
        </div>
        <div className="container">
          <AdminNav isMaster={isMaster} />
        </div>
      </header>
      <main className="container flex-1 py-8">{children}</main>
    </div>
  );
}
