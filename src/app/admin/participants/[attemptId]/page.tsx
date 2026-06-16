import { notFound } from "next/navigation";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteAttemptButton } from "@/components/admin/delete-attempt-button";
import { formatDate, formatSeconds } from "@/lib/utils";
import type { Attempt, Quiz } from "@/lib/types";

export default async function AttemptDetailPage({ params }: { params: { attemptId: string } }) {
  const supabase = createClient();

  const { data: attempt } = await supabase
    .from("attempts")
    .select("*")
    .eq("id", params.attemptId)
    .single<Attempt>();
  if (!attempt) notFound();

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id, title")
    .eq("id", attempt.quiz_id)
    .single<Pick<Quiz, "id" | "title">>();

  // Load this attempt's answers, then resolve question + option texts.
  const { data: rawAnswers } = await supabase
    .from("attempt_answers")
    .select("id, question_id, option_id, answer_time, points, is_correct")
    .eq("attempt_id", params.attemptId);

  const questionIds = (rawAnswers ?? []).map((a) => a.question_id);
  const { data: questions } = questionIds.length
    ? await supabase
        .from("questions")
        .select("id, prompt, position, options(id, text, is_correct)")
        .in("id", questionIds)
    : { data: [] };

  type QRow = {
    id: string;
    prompt: string;
    position: number;
    options: { id: string; text: string; is_correct: boolean }[];
  };
  const qmap = new Map<string, QRow>((questions ?? []).map((q) => [q.id, q as QRow]));

  const detail = (rawAnswers ?? [])
    .map((a) => {
      const q = qmap.get(a.question_id);
      const chosen = q?.options.find((o) => o.id === a.option_id);
      const correct = q?.options.find((o) => o.is_correct);
      return {
        id: a.id,
        position: q?.position ?? 0,
        prompt: q?.prompt ?? "—",
        chosen: chosen?.text ?? "Sin respuesta / tiempo agotado",
        correctText: correct?.text ?? "—",
        isCorrect: a.is_correct,
        time: a.answer_time,
        points: a.points,
      };
    })
    .sort((a, b) => a.position - b.position);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {attempt.participant_first_name} {attempt.participant_last_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {attempt.participant_email} · {quiz?.title} · {formatDate(attempt.created_at)}
          </p>
        </div>
        <div className="flex gap-2">
          {quiz && (
            <Button asChild variant="outline">
              <Link href={`/admin/results/${quiz.id}`}>Volver a resultados</Link>
            </Button>
          )}
          <DeleteAttemptButton
            attemptId={attempt.id}
            redirectTo={quiz ? `/admin/results/${quiz.id}` : "/admin/participants"}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Puntaje total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{attempt.total_score}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Tiempo total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatSeconds(attempt.total_time)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Estado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">
              {attempt.completed ? "Completado" : "Incompleto"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Respuesta por pregunta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {detail.map((d, i) => (
            <div key={d.id} className="rounded-md border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {i + 1}. {d.prompt}
                </p>
                <Badge variant={d.isCorrect ? "success" : "danger"}>
                  {d.isCorrect ? (
                    <Check className="mr-1 h-3 w-3" />
                  ) : (
                    <X className="mr-1 h-3 w-3" />
                  )}
                  {d.points} pts
                </Badge>
              </div>
              <div className="mt-2 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
                <p>
                  Respuesta: <span className="text-foreground">{d.chosen}</span>
                </p>
                {!d.isCorrect && (
                  <p>
                    Correcta: <span className="text-answer-green">{d.correctText}</span>
                  </p>
                )}
                <p>Tiempo usado: {d.time}s</p>
              </div>
            </div>
          ))}
          {detail.length === 0 && (
            <p className="text-sm text-muted-foreground">Sin respuestas registradas.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
