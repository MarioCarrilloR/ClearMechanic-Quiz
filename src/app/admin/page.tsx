import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Quiz } from "@/lib/types";

export default async function AdminDashboardPage() {
  const supabase = createClient();

  const { data: quizzes } = await supabase
    .from("quizzes")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: attempts } = await supabase
    .from("attempts")
    .select("quiz_id, total_score, completed");

  const list = (quizzes ?? []) as Quiz[];
  const totalAttempts = attempts?.length ?? 0;
  const completed = attempts?.filter((a) => a.completed).length ?? 0;
  const avgScore =
    completed > 0
      ? Math.round(
          (attempts ?? [])
            .filter((a) => a.completed)
            .reduce((s, a) => s + a.total_score, 0) / completed
        )
      : 0;

  const metrics = [
    { label: "Quizzes", value: list.length },
    { label: "Participaciones", value: totalAttempts },
    { label: "Completados", value: completed },
    { label: "Puntaje promedio", value: avgScore },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Resumen</h1>
        <Button asChild>
          <Link href="/admin/quizzes/new">Crear quiz</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <Card key={m.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {m.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quizzes recientes</CardTitle>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aún no hay quizzes.{" "}
              <Link href="/admin/quizzes/new" className="text-primary underline">
                Crea el primero
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {list.slice(0, 6).map((q) => {
                const qa = (attempts ?? []).filter((a) => a.quiz_id === q.id);
                return (
                  <li key={q.id} className="flex items-center justify-between py-3">
                    <div>
                      <Link href={`/admin/quizzes/${q.id}`} className="font-medium hover:underline">
                        {q.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {qa.length} participaciones {q.archived ? "· archivado" : ""}
                      </p>
                    </div>
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/admin/results/${q.id}`}>Ver resultados</Link>
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
