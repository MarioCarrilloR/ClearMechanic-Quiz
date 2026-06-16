"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { Quiz } from "@/lib/types";

export interface QuizInput {
  title: string;
  description?: string | null;
  category?: string | null;
  cover_image_url?: string | null;
  starts_at?: string | null;
  expires_at?: string | null;
  allow_retries: boolean;
}

export async function createQuiz(input: QuizInput): Promise<{ id: string }> {
  const user = await requireAdmin();
  const supabase = createClient();

  const { data, error } = await supabase
    .from("quizzes")
    .insert({
      title: input.title,
      description: input.description ?? null,
      category: input.category ?? null,
      cover_image_url: input.cover_image_url ?? null,
      starts_at: input.starts_at || null,
      expires_at: input.expires_at || null,
      allow_retries: input.allow_retries,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/admin/quizzes");
  return { id: data.id };
}

export async function updateQuiz(id: string, input: QuizInput): Promise<void> {
  await requireAdmin();
  const supabase = createClient();

  const { error } = await supabase
    .from("quizzes")
    .update({
      title: input.title,
      description: input.description ?? null,
      category: input.category ?? null,
      cover_image_url: input.cover_image_url ?? null,
      starts_at: input.starts_at || null,
      expires_at: input.expires_at || null,
      allow_retries: input.allow_retries,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/admin/quizzes");
  revalidatePath(`/admin/quizzes/${id}`);
}

export async function setQuizArchived(id: string, archived: boolean): Promise<void> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("quizzes").update({ archived }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/quizzes");
}

export async function deleteQuiz(id: string): Promise<void> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("quizzes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/quizzes");
}

/** Duplicate a quiz with all of its questions and options. */
export async function duplicateQuiz(id: string): Promise<{ id: string }> {
  const user = await requireAdmin();
  const supabase = createClient();

  const { data: original, error: qErr } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", id)
    .single<Quiz>();
  if (qErr || !original) throw new Error(qErr?.message ?? "Quiz no encontrado");

  const { data: newQuiz, error: insErr } = await supabase
    .from("quizzes")
    .insert({
      title: `${original.title} (copia)`,
      description: original.description,
      category: original.category,
      cover_image_url: original.cover_image_url,
      starts_at: original.starts_at,
      expires_at: original.expires_at,
      allow_retries: original.allow_retries,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (insErr || !newQuiz) throw new Error(insErr?.message ?? "No se pudo duplicar");

  const { data: questions } = await supabase
    .from("questions")
    .select("*, options(*)")
    .eq("quiz_id", id)
    .order("position");

  for (const q of questions ?? []) {
    const { data: newQ, error: nqErr } = await supabase
      .from("questions")
      .insert({
        quiz_id: newQuiz.id,
        prompt: q.prompt,
        type: q.type,
        image_url: q.image_url,
        time_limit: q.time_limit,
        position: q.position,
        category: q.category,
        in_bank: false,
      })
      .select("id")
      .single();
    if (nqErr || !newQ) continue;

    const opts = (q.options ?? []).map(
      (o: { text: string; is_correct: boolean; position: number }) => ({
        question_id: newQ.id,
        text: o.text,
        is_correct: o.is_correct,
        position: o.position,
      })
    );
    if (opts.length) await supabase.from("options").insert(opts);
  }

  revalidatePath("/admin/quizzes");
  return { id: newQuiz.id };
}
