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
import type { Quiz } from "@/lib/types";

export default async function ResultsOverviewPage() {
  const supabase = createClient();
  const { data: quizzes } = await supabase
    .from("quizzes")
    .select("*")
    .order("created_at", { ascending: false });
  const { data: attempts } = await supabase
    .from("attempts")
    .select("quiz_id, total_score, completed");

  const list = (quizzes ?? []) as Quiz[];

  function metrics(quizId: string) {
    const qa = (attempts ?? []).filter((a) => a.quiz_id === quizId);
    const completed = qa.filter((a) => a.completed);
    const avg =
      completed.length > 0
        ? Math.round(completed.reduce((s, a) => s + a.total_score, 0) / completed.length)
        : 0;
    const rate = qa.length > 0 ? Math.round((completed.length / qa.length) * 100) : 0;
    return { participants: qa.length, avg, rate };
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Resultados</h1>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quiz</TableHead>
                <TableHead>Participantes</TableHead>
                <TableHead>Promedio</TableHead>
                <TableHead>Tasa de finalización</TableHead>
                <TableHead className="text-right">Detalle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((q) => {
                const m = metrics(q.id);
                return (
                  <TableRow key={q.id}>
                    <TableCell className="font-medium">{q.title}</TableCell>
                    <TableCell>{m.participants}</TableCell>
                    <TableCell>{m.avg}</TableCell>
                    <TableCell>{m.rate}%</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/admin/results/${q.id}`}>Ver</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {list.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No hay quizzes todavía.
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
