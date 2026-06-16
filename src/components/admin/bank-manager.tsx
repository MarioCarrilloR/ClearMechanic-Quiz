"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { QuestionForm } from "@/components/admin/question-form";
import { deleteQuestion } from "@/actions/questions";
import type { QuestionWithOptions } from "@/lib/types";

export function BankManager({ initialQuestions }: { initialQuestions: QuestionWithOptions[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [, start] = useTransition();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<QuestionWithOptions | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(initialQuestions.map((q) => q.category).filter(Boolean))) as string[],
    [initialQuestions]
  );

  const filtered = initialQuestions.filter((q) => {
    const matchText = !search.trim() || q.prompt.toLowerCase().includes(search.toLowerCase());
    const matchCat = !category || q.category === category;
    return matchText && matchCat;
  });

  function remove(q: QuestionWithOptions) {
    start(async () => {
      try {
        await deleteQuestion(q.id, q.quiz_id);
        toast({ title: "Pregunta eliminada" });
        router.refresh();
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Buscar..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-md border border-input bg-background/40 px-3 text-sm"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Button className="ml-auto" onClick={() => setCreating(true)}>
          Nueva pregunta
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No hay preguntas.</p>
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((q) => (
                <li key={q.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{q.prompt}</p>
                    <div className="mt-1 flex gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary">
                        {q.type === "truefalse" ? "V/F" : "Opción múltiple"}
                      </Badge>
                      {q.category && <span>{q.category}</span>}
                      <span>· {q.time_limit}s</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(q)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => remove(q)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva pregunta</DialogTitle>
          </DialogHeader>
          <QuestionForm quizId={null} onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar pregunta</DialogTitle>
          </DialogHeader>
          {editing && (
            <QuestionForm quizId={editing.quiz_id} question={editing} onDone={() => setEditing(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
