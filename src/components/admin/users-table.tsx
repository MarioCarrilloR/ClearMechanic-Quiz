"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { setUserRole, setUserRevoked } from "@/actions/users";
import { formatDate } from "@/lib/utils";
import type { AppUser } from "@/lib/types";

export function UsersTable({ users, masterId }: { users: AppUser[]; masterId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();

  function run(fn: () => Promise<unknown>, ok: string) {
    start(async () => {
      try {
        await fn();
        toast({ title: ok });
        router.refresh();
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Registrado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const isMaster = u.role === "master";
              const isSelf = u.id === masterId;
              const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || "—";
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={isMaster ? "default" : u.role === "admin" ? "secondary" : "outline"}>
                      {u.role}
                    </Badge>
                    {u.revoked && (
                      <Badge variant="danger" className="ml-2">
                        revocado
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(u.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    {isMaster ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : (
                      <div className="flex justify-end gap-2">
                        {u.role === "participant" ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={pending || isSelf}
                            onClick={() => run(() => setUserRole(u.id, "admin"), "Ahora es administrador")}
                          >
                            Hacer admin
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pending || isSelf}
                            onClick={() =>
                              run(() => setUserRole(u.id, "participant"), "Rol cambiado a participante")
                            }
                          >
                            Quitar admin
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={u.revoked ? "outline" : "destructive"}
                          disabled={pending || isSelf}
                          onClick={() =>
                            run(
                              () => setUserRevoked(u.id, !u.revoked),
                              u.revoked ? "Acceso restaurado" : "Acceso revocado"
                            )
                          }
                        >
                          {u.revoked ? "Restaurar" : "Revocar"}
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
