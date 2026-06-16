import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResultsTable } from "@/components/admin/results-table";
import { Leaderboard } from "@/components/admin/leaderboard";
import { QuestionStatsChart } from "@/components/admin/question-stats-chart";
import type { Attempt, Quiz, Question } from "@/lib/types";

export default async function QuizResultsPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: quiz } = await supabase.from("quizzes").select("*").eq("id", params.id).single<Quiz>();
  if (!quiz) notFound();

  const { data: attemptsData } = await supabase
    .from("attempts")
    .select("*")
    .eq("quiz_id", params.id)
    .order("total_score", { ascending: false });
  const attempts = (attemptsData ?? []) as Attempt[];

  const { data: questions } = await supabase
    .from("questions")
    .select("id, prompt, position")
    .eq("quiz_id", params.id)
    .order("position");

  // Per-question correct/incorrect counts.
  const attemptIds = attempts.map((a) => a.id);
  const { data: answers } = attemptIds.length
    ? await supabase
        .from("attempt_answers")
        .select("attempt_id, question_id, is_correct")
        .in("attempt_id", attemptIds)
    : { data: [] };

  // Correct-answer count per attempt, to show "X/total" without the detail view.
  const totalQuestions = (questions ?? []).length;
  const correctByAttempt: Record<string, number> = {};
  for (const a of answers ?? []) {
    if (a.is_correct) correctByAttempt[a.attempt_id] = (correctByAttempt[a.attempt_id] ?? 0) + 1;
  }

  const stats = (questions ?? []).map((q: Pick<Question, "id" | "prompt" | "position">, i) => {
    const a = (answers ?? []).filter((x) => x.question_id === q.id);
    const correct = a.filter((x) => x.is_correct).length;
    const incorrect = a.length - correct;
    return {
      label: `P${i + 1}`,
      prompt: q.prompt,
      correct,
      incorrect,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{quiz.title}</h1>
          <p className="text-sm text-muted-foreground">{attempts.length} participaciones</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href={`/admin/quizzes/${quiz.id}`}>Editar quiz</Link>
          </Button>
          <Button asChild>
            <a href={`/admin/results/${quiz.id}/export`}>Exportar CSV</a>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Leaderboard (Top 10)</CardTitle>
          </CardHeader>
          <CardContent>
            <Leaderboard attempts={attempts.slice(0, 10)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Respuestas por pregunta</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay preguntas.</p>
            ) : (
              <QuestionStatsChart data={stats} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Participantes</CardTitle>
        </CardHeader>
        <CardContent>
          <ResultsTable
            attempts={attempts}
            correctByAttempt={correctByAttempt}
            totalQuestions={totalQuestions}
          />
        </CardContent>
      </Card>
    </div>
  );
}
