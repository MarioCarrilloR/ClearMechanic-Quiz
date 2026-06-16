"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { QuestionForm } from "@/components/admin/question-form";
import { BankImportDialog } from "@/components/admin/bank-import-dialog";
import { reorderQuestions, deleteQuestion } from "@/actions/questions";
import type { QuestionWithOptions } from "@/lib/types";

export function QuestionManager({
  quizId,
  initialQuestions,
}: {
  quizId: string;
  initialQuestions: QuestionWithOptions[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [, start] = useTransition();
  const [questions, setQuestions] = useState(initialQuestions);
  const [editing, setEditing] = useState<QuestionWithOptions | null>(null);
  const [creating, setCreating] = useState(false);

  // Keep local list in sync when the server refreshes props (new render).
  if (
    initialQuestions.map((q) => q.id).join() !== questions.map((q) => q.id).join() &&
    !creating &&
    !editing
  ) {
    setQuestions(initialQuestions);
  }

  function onDragEnd(result: DropResult) {
    if (!result.destination) return;
    const next = Array.from(questions);
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    setQuestions(next);
    start(async () => {
      try {
        await reorderQuestions(quizId, next.map((q) => q.id));
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  function remove(q: QuestionWithOptions) {
    start(async () => {
      try {
        await deleteQuestion(q.id, quizId);
        setQuestions((prev) => prev.filter((x) => x.id !== q.id));
        toast({ title: "Pregunta eliminada" });
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Preguntas ({questions.length})</h2>
        <div className="flex gap-2">
          <BankImportDialog quizId={quizId} onImported={() => router.refresh()} />
          <Button size="sm" onClick={() => setCreating(true)}>
            Nueva pregunta
          </Button>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Aún no hay preguntas. Crea una nueva o impórtala del banco.
        </p>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="questions">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                {questions.map((q, index) => (
                  <Draggable key={q.id} draggableId={q.id} index={index}>
                    {(prov) => (
                      <div
                        ref={prov.innerRef}
                        {...(prov.draggableProps as unknown as React.HTMLAttributes<HTMLDivElement>)}
                        className="flex items-center gap-3 rounded-md border border-border bg-card p-3"
                      >
                        <span {...prov.dragHandleProps} className="cursor-grab text-muted-foreground">
                          <GripVertical className="h-5 w-5" />
                        </span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{q.prompt}</p>
                          <div className="flex gap-2 text-xs text-muted-foreground">
                            <Badge variant="secondary">
                              {q.type === "truefalse" ? "V/F" : "Opción múltiple"}
                            </Badge>
                            <span>{q.time_limit}s</span>
                            <span>· {q.options.length} opciones</span>
                            {q.options.length === 0 && (
                              <Badge variant="danger">⚠ Sin opciones — edítala</Badge>
                            )}
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setEditing(q)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => remove(q)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva pregunta</DialogTitle>
          </DialogHeader>
          <QuestionForm quizId={quizId} onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar pregunta</DialogTitle>
          </DialogHeader>
          {editing && (
            <QuestionForm quizId={quizId} question={editing} onDone={() => setEditing(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
