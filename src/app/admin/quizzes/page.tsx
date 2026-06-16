import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { QuizCard } from "@/components/admin/quiz-card";
import type { Quiz } from "@/lib/types";

export default async function QuizzesPage() {
  const supabase = createClient();
  const { data } = await supabase.from("quizzes").select("*").order("created_at", { ascending: false });

  const quizzes = (data ?? []) as Quiz[];
  const { data: counts } = await supabase.from("questions").select("quiz_id");
  const questionCount = (quizId: string) =>
    (counts ?? []).filter((c) => c.quiz_id === quizId).length;

  const active = quizzes.filter((q) => !q.archived);
  const archived = quizzes.filter((q) => q.archived);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Quizzes</h1>
        <Button asChild>
          <Link href="/admin/quizzes/new">Crear quiz</Link>
        </Button>
      </div>

      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay quizzes activos.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {active.map((q) => (
            <QuizCard key={q.id} quiz={q} questionCount={questionCount(q.id)} />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-muted-foreground">Archivados</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {archived.map((q) => (
              <QuizCard key={q.id} quiz={q} questionCount={questionCount(q.id)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
