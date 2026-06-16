"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUpload } from "@/components/admin/image-upload";
import { useToast } from "@/components/ui/use-toast";
import { TIME_LIMIT_OPTIONS } from "@/lib/utils";
import { createQuestion, updateQuestion, type QuestionInput } from "@/actions/questions";
import type { QuestionType, QuestionWithOptions } from "@/lib/types";
import { Check, Plus, Trash2 } from "lucide-react";

interface EditableOption {
  text: string;
  is_correct: boolean;
}

const ANSWER_COLORS = ["bg-answer-red", "bg-answer-blue", "bg-answer-yellow", "bg-answer-green"];

export function QuestionForm({
  quizId,
  question,
  onDone,
}: {
  quizId: string | null;
  question?: QuestionWithOptions;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();

  const [prompt, setPrompt] = useState(question?.prompt ?? "");
  const [type, setType] = useState<QuestionType>(question?.type ?? "multiple");
  const [timeLimit, setTimeLimit] = useState<number>(question?.time_limit ?? 30);
  const [category, setCategory] = useState(question?.category ?? "");
  const [image, setImage] = useState<string | null>(question?.image_url ?? null);
  const [options, setOptions] = useState<EditableOption[]>(() => {
    if (question) {
      return [...question.options]
        .sort((a, b) => a.position - b.position)
        .map((o) => ({ text: o.text, is_correct: o.is_correct }));
    }
    return [
      { text: "", is_correct: true },
      { text: "", is_correct: false },
    ];
  });

  function switchType(next: QuestionType) {
    setType(next);
    if (next === "truefalse") {
      setOptions([
        { text: "Verdadero", is_correct: true },
        { text: "Falso", is_correct: false },
      ]);
    } else if (options.length < 2) {
      setOptions([
        { text: "", is_correct: true },
        { text: "", is_correct: false },
      ]);
    }
  }

  function setCorrect(index: number) {
    setOptions((prev) => prev.map((o, i) => ({ ...o, is_correct: i === index })));
  }

  function updateText(index: number, text: string) {
    setOptions((prev) => prev.map((o, i) => (i === index ? { ...o, text } : o)));
  }

  function addOption() {
    if (options.length >= 4) return;
    setOptions((prev) => [...prev, { text: "", is_correct: false }]);
  }

  function removeOption(index: number) {
    if (options.length <= 2) return;
    setOptions((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (!next.some((o) => o.is_correct)) next[0].is_correct = true;
      return next;
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload: QuestionInput = {
      quiz_id: quizId,
      prompt: prompt.trim(),
      type,
      image_url: image,
      time_limit: timeLimit,
      category: category.trim() || null,
      options,
    };
    start(async () => {
      try {
        if (question) {
          await updateQuestion(question.id, payload);
          toast({ title: "Pregunta actualizada" });
        } else {
          await createQuestion(payload);
          toast({ title: "Pregunta creada" });
        }
        router.refresh();
        onDone?.();
      } catch (err) {
        toast({ variant: "destructive", title: "Error", description: (err as Error).message });
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="prompt">Enunciado *</Label>
        <Textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} required />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Tipo</Label>
          <Select value={type} onValueChange={(v) => switchType(v as QuestionType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="multiple">Opción múltiple</SelectItem>
              <SelectItem value="truefalse">Verdadero / Falso</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Tiempo límite</Label>
          <Select value={String(timeLimit)} onValueChange={(v) => setTimeLimit(Number(v))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIME_LIMIT_OPTIONS.map((t) => (
                <SelectItem key={t} value={String(t)}>
                  {t} segundos
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qcategory">Categoría</Label>
          <Input id="qcategory" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Imagen (opcional)</Label>
        <ImageUpload value={image} onChange={setImage} folder="questions" />
      </div>

      <div className="space-y-2">
        <Label>Opciones (marca la correcta)</Label>
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCorrect(i)}
              title="Marcar como correcta"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white ${ANSWER_COLORS[i % 4]} ${
                opt.is_correct ? "ring-2 ring-white ring-offset-2 ring-offset-card" : "opacity-70"
              }`}
            >
              {opt.is_correct ? <Check className="h-4 w-4" /> : i + 1}
            </button>
            <Input
              value={opt.text}
              placeholder={`Opción ${i + 1}`}
              onChange={(e) => updateText(i, e.target.value)}
              disabled={type === "truefalse"}
            />
            {type === "multiple" && options.length > 2 && (
              <Button type="button" variant="ghost" size="icon" onClick={() => removeOption(i)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ))}
        {type === "multiple" && options.length < 4 && (
          <Button type="button" variant="outline" size="sm" onClick={addOption}>
            <Plus className="h-4 w-4" /> Añadir opción
          </Button>
        )}
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={pending}>
          {question ? "Guardar" : "Crear pregunta"}
        </Button>
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
