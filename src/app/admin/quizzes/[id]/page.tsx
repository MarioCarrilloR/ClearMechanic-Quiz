import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QuizForm } from "@/components/admin/quiz-form";
import { QuestionManager } from "@/components/admin/question-manager";
import { ShareLink } from "@/components/admin/share-link";
import type { Quiz, QuestionWithOptions } from "@/lib/types";

export default async function EditQuizPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", params.id)
    .single<Quiz>();
  if (!quiz) notFound();

  const { data: questions } = await supabase
    .from("questions")
    .select("*, options(*)")
    .eq("quiz_id", params.id)
    .order("position");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{quiz.title}</h1>
          <p className="text-sm text-muted-foreground">Editar quiz y preguntas</p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/admin/results/${quiz.id}`}>Ver resultados</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Link para compartir</CardTitle>
        </CardHeader>
        <CardContent>
          <ShareLink token={quiz.share_token} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detalles</CardTitle>
        </CardHeader>
        <CardContent>
          <QuizForm quiz={quiz} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <QuestionManager
            quizId={quiz.id}
            initialQuestions={(questions ?? []) as QuestionWithOptions[]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
