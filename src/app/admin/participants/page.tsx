import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeleteAttemptButton } from "@/components/admin/delete-attempt-button";
import { formatDate } from "@/lib/utils";
import type { Attempt, Quiz } from "@/lib/types";

export default async function ParticipantsPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const supabase = createClient();
  const term = searchParams.q?.trim() ?? "";

  let query = supabase
    .from("attempts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (term) {
    query = query.or(
      `participant_email.ilike.%${term}%,participant_first_name.ilike.%${term}%,participant_last_name.ilike.%${term}%`
    );
  }

  const { data: attempts } = await query;
  const rows = (attempts ?? []) as Attempt[];

  const quizIds = Array.from(new Set(rows.map((a) => a.quiz_id)));
  const { data: quizzes } = quizIds.length
    ? await supabase.from("quizzes").select("id, title").in("id", quizIds)
    : { data: [] };
  const quizTitle = (id: string) =>
    (quizzes as Pick<Quiz, "id" | "title">[] | null)?.find((q) => q.id === id)?.title ?? "—";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Participantes</h1>
        <p className="text-sm text-muted-foreground">
          Busca el historial de un participante por correo o nombre.
        </p>
      </div>

      <form className="flex gap-2" action="/admin/participants" method="get">
        <Input name="q" defaultValue={term} placeholder="Correo o nombre..." className="max-w-sm" />
        <Button type="submit">Buscar</Button>
      </form>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Participante</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Quiz</TableHead>
                <TableHead>Puntaje</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Detalle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">
                    {a.participant_first_name} {a.participant_last_name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{a.participant_email}</TableCell>
                  <TableCell>{quizTitle(a.quiz_id)}</TableCell>
                  <TableCell className="font-semibold text-primary">{a.total_score}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(a.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/admin/participants/${a.id}`}>Ver</Link>
                      </Button>
                      <DeleteAttemptButton attemptId={a.id} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Sin resultados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
