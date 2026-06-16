"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { deleteAttempt } from "@/actions/attempts";
import { formatDate, formatSeconds } from "@/lib/utils";
import type { Attempt } from "@/lib/types";

type SortKey = "name" | "score" | "date";

export function ResultsTable({
  attempts,
  correctByAttempt,
  totalQuestions,
}: {
  attempts: Attempt[];
  correctByAttempt: Record<string, number>;
  totalQuestions: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [asc, setAsc] = useState(false);

  function remove(id: string) {
    start(async () => {
      try {
        await deleteAttempt(id);
        toast({ title: "Participante eliminado" });
        setConfirmId(null);
        router.refresh();
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  function toggle(key: SortKey) {
    if (key === sortKey) setAsc((p) => !p);
    else {
      setSortKey(key);
      setAsc(key === "name");
    }
  }

  const sorted = [...attempts].sort((a, b) => {
    let cmp = 0;
    if (sortKey === "name")
      cmp = `${a.participant_first_name} ${a.participant_last_name}`.localeCompare(
        `${b.participant_first_name} ${b.participant_last_name}`
      );
    else if (sortKey === "score") cmp = a.total_score - b.total_score;
    else cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return asc ? cmp : -cmp;
  });

  if (attempts.length === 0) {
    return <p className="text-sm text-muted-foreground">Aún no hay participantes.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            <button className="flex items-center gap-1" onClick={() => toggle("name")}>
              Nombre <ArrowUpDown className="h-3 w-3" />
            </button>
          </TableHead>
          <TableHead>Correo</TableHead>
          <TableHead>
            <button className="flex items-center gap-1" onClick={() => toggle("score")}>
              Puntaje <ArrowUpDown className="h-3 w-3" />
            </button>
          </TableHead>
          <TableHead>Correctas</TableHead>
          <TableHead>Tiempo</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>
            <button className="flex items-center gap-1" onClick={() => toggle("date")}>
              Fecha <ArrowUpDown className="h-3 w-3" />
            </button>
          </TableHead>
          <TableHead className="text-right">Detalle</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((a) => (
          <TableRow key={a.id}>
            <TableCell className="font-medium">
              {a.participant_first_name} {a.participant_last_name}
            </TableCell>
            <TableCell className="text-muted-foreground">{a.participant_email}</TableCell>
            <TableCell className="font-semibold text-primary">{a.total_score}</TableCell>
            <TableCell>
              {correctByAttempt[a.id] ?? 0}
              <span className="text-muted-foreground">/{totalQuestions}</span>
            </TableCell>
            <TableCell>{formatSeconds(a.total_time)}</TableCell>
            <TableCell>
              {a.completed ? (
                <span className="text-answer-green">Completado</span>
              ) : (
                <span className="text-muted-foreground">Incompleto</span>
              )}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">{formatDate(a.created_at)}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button asChild size="sm" variant="ghost">
                  <Link href={`/admin/participants/${a.id}`}>Ver</Link>
                </Button>
                {confirmId === a.id ? (
                  <>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={pending}
                      onClick={() => remove(a.id)}
                    >
                      Confirmar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>
                      Cancelar
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setConfirmId(a.id)}>
                    Eliminar
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
