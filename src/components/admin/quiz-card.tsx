"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShareLink } from "@/components/admin/share-link";
import { useToast } from "@/components/ui/use-toast";
import { formatDate } from "@/lib/utils";
import { duplicateQuiz, setQuizArchived, deleteQuiz } from "@/actions/quizzes";
import type { Quiz } from "@/lib/types";

export function QuizCard({ quiz, questionCount }: { quiz: Quiz; questionCount: number }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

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
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{quiz.title}</CardTitle>
          {quiz.category && <Badge variant="secondary">{quiz.category}</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">
          {questionCount} preguntas · creado {formatDate(quiz.created_at)}
        </p>
      </CardHeader>
      <CardContent className="mt-auto space-y-3">
        <ShareLink token={quiz.share_token} />
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="secondary">
            <Link href={`/admin/quizzes/${quiz.id}`}>Editar</Link>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link href={`/admin/results/${quiz.id}`}>Resultados</Link>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() => run(() => duplicateQuiz(quiz.id), "Quiz duplicado")}
          >
            Duplicar
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() =>
              run(
                () => setQuizArchived(quiz.id, !quiz.archived),
                quiz.archived ? "Quiz restaurado" : "Quiz archivado"
              )
            }
          >
            {quiz.archived ? "Restaurar" : "Archivar"}
          </Button>
          {confirmDelete ? (
            <Button
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => deleteQuiz(quiz.id), "Quiz eliminado")}
            >
              Confirmar
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>
              Eliminar
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
