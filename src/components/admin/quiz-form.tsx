"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ImageUpload } from "@/components/admin/image-upload";
import { useToast } from "@/components/ui/use-toast";
import { createQuiz, updateQuiz, type QuizInput } from "@/actions/quizzes";
import type { Quiz } from "@/lib/types";

/** Format an ISO timestamp for a date input (local date, no time). */
function toDateInput(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function QuizForm({ quiz }: { quiz?: Quiz }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();

  const [title, setTitle] = useState(quiz?.title ?? "");
  const [description, setDescription] = useState(quiz?.description ?? "");
  const [category, setCategory] = useState(quiz?.category ?? "");
  const [cover, setCover] = useState<string | null>(quiz?.cover_image_url ?? null);
  const [startsAt, setStartsAt] = useState(toDateInput(quiz?.starts_at ?? null));
  const [expiresAt, setExpiresAt] = useState(toDateInput(quiz?.expires_at ?? null));
  const [allowRetries, setAllowRetries] = useState(quiz?.allow_retries ?? false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast({ variant: "destructive", title: "El título es obligatorio" });
      return;
    }
    const payload: QuizInput = {
      title: title.trim(),
      description: description.trim() || null,
      category: category.trim() || null,
      cover_image_url: cover,
      // Date-only inputs: start = beginning of that day, expiry = end of that day (local time).
      starts_at: startsAt ? new Date(`${startsAt}T00:00:00`).toISOString() : null,
      expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59.999`).toISOString() : null,
      allow_retries: allowRetries,
    };

    start(async () => {
      try {
        if (quiz) {
          await updateQuiz(quiz.id, payload);
          toast({ title: "Quiz actualizado" });
          router.refresh();
        } else {
          const { id } = await createQuiz(payload);
          toast({ title: "Quiz creado" });
          router.push(`/admin/quizzes/${id}`);
        }
      } catch (err) {
        toast({ variant: "destructive", title: "Error", description: (err as Error).message });
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category">Categoría / etiqueta</Label>
          <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Imagen de portada</Label>
          <ImageUpload value={cover} onChange={setCover} folder="covers" />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="startsAt">Fecha de inicio (opcional)</Label>
          <Input
            id="startsAt"
            type="date"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="expiresAt">Fecha de expiración (opcional)</Label>
          <Input
            id="expiresAt"
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border border-border p-4">
        <div>
          <Label>Permitir más de un intento</Label>
          <p className="text-xs text-muted-foreground">
            Si está apagado, cada correo solo puede responder una vez.
          </p>
        </div>
        <Switch checked={allowRetries} onCheckedChange={setAllowRetries} />
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {quiz ? "Guardar cambios" : "Crear quiz"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
