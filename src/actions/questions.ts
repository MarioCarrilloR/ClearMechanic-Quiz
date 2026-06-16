"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { QuestionType } from "@/lib/types";

export interface OptionInput {
  text: string;
  is_correct: boolean;
}

export interface QuestionInput {
  quiz_id: string | null;
  prompt: string;
  type: QuestionType;
  image_url?: string | null;
  time_limit: number;
  category?: string | null;
  options: OptionInput[];
}

function validate(input: QuestionInput) {
  if (!input.prompt.trim()) throw new Error("El enunciado es obligatorio.");
  const opts = input.options.filter((o) => o.text.trim());
  if (input.type === "truefalse" && opts.length !== 2)
    throw new Error("Verdadero/Falso requiere exactamente 2 opciones.");
  if (input.type === "multiple" && (opts.length < 2 || opts.length > 4))
    throw new Error("Opción múltiple requiere de 2 a 4 opciones.");
  if (!opts.some((o) => o.is_correct)) throw new Error("Marca al menos una opción correcta.");
  return opts;
}

export async function createQuestion(input: QuestionInput): Promise<{ id: string }> {
  await requireAdmin();
  const opts = validate(input);
  const supabase = createClient();

  // Next position within the quiz (if attached to one).
  let position = 0;
  if (input.quiz_id) {
    const { count } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("quiz_id", input.quiz_id);
    position = count ?? 0;
  }

  const { data: q, error } = await supabase
    .from("questions")
    .insert({
      quiz_id: input.quiz_id,
      prompt: input.prompt,
      type: input.type,
      image_url: input.image_url ?? null,
      time_limit: input.time_limit,
      category: input.category ?? null,
      position,
      in_bank: true,
    })
    .select("id")
    .single();
  if (error || !q) throw new Error(error?.message ?? "No se pudo crear la pregunta");

  const { error: optError } = await supabase.from("options").insert(
    opts.map((o, i) => ({ question_id: q.id, text: o.text, is_correct: o.is_correct, position: i }))
  );
  if (optError) {
    // Roll back so we never leave an answerless question behind.
    await supabase.from("questions").delete().eq("id", q.id);
    throw new Error(`No se pudieron guardar las opciones: ${optError.message}`);
  }

  if (input.quiz_id) revalidatePath(`/admin/quizzes/${input.quiz_id}`);
  revalidatePath("/admin/bank");
  return { id: q.id };
}

export async function updateQuestion(id: string, input: QuestionInput): Promise<void> {
  await requireAdmin();
  const opts = validate(input);
  const supabase = createClient();

  const { error } = await supabase
    .from("questions")
    .update({
      prompt: input.prompt,
      type: input.type,
      image_url: input.image_url ?? null,
      time_limit: input.time_limit,
      category: input.category ?? null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  // Replace options.
  const { error: delError } = await supabase.from("options").delete().eq("question_id", id);
  if (delError) throw new Error(delError.message);
  const { error: optError } = await supabase.from("options").insert(
    opts.map((o, i) => ({ question_id: id, text: o.text, is_correct: o.is_correct, position: i }))
  );
  if (optError) throw new Error(`No se pudieron guardar las opciones: ${optError.message}`);

  if (input.quiz_id) revalidatePath(`/admin/quizzes/${input.quiz_id}`);
  revalidatePath("/admin/bank");
}

export async function deleteQuestion(id: string, quizId?: string | null): Promise<void> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("questions").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (quizId) revalidatePath(`/admin/quizzes/${quizId}`);
  revalidatePath("/admin/bank");
}

/** Persist a new ordering of questions within a quiz. */
export async function reorderQuestions(quizId: string, orderedIds: string[]): Promise<void> {
  await requireAdmin();
  const supabase = createClient();
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("questions").update({ position: index }).eq("id", id)
    )
  );
  revalidatePath(`/admin/quizzes/${quizId}`);
}

/** Copy bank questions into a quiz (deep clone of options). */
export async function importFromBank(quizId: string, questionIds: string[]): Promise<void> {
  await requireAdmin();
  const supabase = createClient();

  const { count } = await supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("quiz_id", quizId);
  let position = count ?? 0;

  const { data: sources } = await supabase
    .from("questions")
    .select("*, options(*)")
    .in("id", questionIds);

  for (const src of sources ?? []) {
    const { data: newQ } = await supabase
      .from("questions")
      .insert({
        quiz_id: quizId,
        prompt: src.prompt,
        type: src.type,
        image_url: src.image_url,
        time_limit: src.time_limit,
        category: src.category,
        position: position++,
        in_bank: false,
      })
      .select("id")
      .single();
    if (!newQ) continue;
    const opts = (src.options ?? []).map(
      (o: { text: string; is_correct: boolean; position: number }) => ({
        question_id: newQ.id,
        text: o.text,
        is_correct: o.is_correct,
        position: o.position,
      })
    );
    if (opts.length) await supabase.from("options").insert(opts);
  }

  revalidatePath(`/admin/quizzes/${quizId}`);
}
