"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { computeScore } from "@/lib/utils";
import type { PublicQuestion, Quiz } from "@/lib/types";

export interface StartResult {
  attemptId: string;
  quizTitle: string;
  questions: PublicQuestion[];
}

function quizIsOpen(quiz: Quiz): string | null {
  const now = Date.now();
  if (quiz.archived) return "Este quiz no está disponible.";
  if (quiz.starts_at && new Date(quiz.starts_at).getTime() > now)
    return "Este quiz aún no ha comenzado.";
  if (quiz.expires_at && new Date(quiz.expires_at).getTime() < now)
    return "Este quiz ya expiró.";
  return null;
}

/**
 * Registers a participant and starts an attempt.
 * Returns the questions WITHOUT correctness info (anti-cheat).
 */
export async function startAttempt(
  token: string,
  participant: { first_name: string; last_name: string; email: string }
): Promise<StartResult> {
  const first = participant.first_name.trim();
  const last = participant.last_name.trim();
  const email = participant.email.trim().toLowerCase();
  if (!first || !last || !email) throw new Error("Completa nombre, apellido y correo.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Correo inválido.");

  const supabase = createAdminClient();

  const { data: quiz, error } = await supabase
    .from("quizzes")
    .select("*")
    .eq("share_token", token)
    .single<Quiz>();
  if (error || !quiz) throw new Error("Quiz no encontrado.");

  const closed = quizIsOpen(quiz);
  if (closed) throw new Error(closed);

  // Enforce single-attempt policy.
  if (!quiz.allow_retries) {
    const { data: prior } = await supabase
      .from("attempts")
      .select("id")
      .eq("quiz_id", quiz.id)
      .eq("participant_email", email)
      .limit(1);
    if (prior && prior.length > 0)
      throw new Error("Ya respondiste este quiz. No se permiten más intentos.");
  }

  const { data: questions } = await supabase
    .from("questions")
    .select("id, prompt, type, image_url, time_limit, position, options(id, text, position)")
    .eq("quiz_id", quiz.id)
    .order("position");

  // Skip malformed questions that have no options — they cannot be answered
  // and would otherwise soft-lock the participant.
  const answerable = (questions ?? []).filter((q) => (q.options ?? []).length > 0);
  if (answerable.length === 0)
    throw new Error("Este quiz todavía no tiene preguntas.");

  const { data: attempt, error: aErr } = await supabase
    .from("attempts")
    .insert({
      quiz_id: quiz.id,
      participant_first_name: first,
      participant_last_name: last,
      participant_email: email,
    })
    .select("id")
    .single();
  if (aErr || !attempt) throw new Error(aErr?.message ?? "No se pudo iniciar el intento.");

  const publicQuestions: PublicQuestion[] = answerable.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    type: q.type,
    image_url: q.image_url,
    time_limit: q.time_limit,
    position: q.position,
    options: (q.options ?? [])
      .sort((a, b) => a.position - b.position)
      .map((o) => ({ id: o.id, text: o.text, position: o.position })),
  }));

  return { attemptId: attempt.id, quizTitle: quiz.title, questions: publicQuestions };
}

export interface AnswerResult {
  isCorrect: boolean;
  points: number;
  correctOptionId: string | null;
}

/**
 * Scores a single answer server-side. `remainingMs` is how much time was
 * left on the question's timer when the participant answered (0 if timed out).
 */
export async function submitAnswer(
  attemptId: string,
  questionId: string,
  optionId: string | null,
  remainingMs: number
): Promise<AnswerResult> {
  const supabase = createAdminClient();

  // Load question + its options (server is the source of truth for correctness).
  const { data: question, error } = await supabase
    .from("questions")
    .select("id, time_limit, options(id, is_correct)")
    .eq("id", questionId)
    .single<{ id: string; time_limit: number; options: { id: string; is_correct: boolean }[] }>();
  if (error || !question) throw new Error("Pregunta no encontrada.");

  const correctOption = question.options.find((o) => o.is_correct) ?? null;
  const isCorrect = !!optionId && !!correctOption && optionId === correctOption.id;
  const safeRemaining = Math.max(0, Math.min(remainingMs, question.time_limit * 1000));
  const points = computeScore(isCorrect, safeRemaining, question.time_limit);
  const answerTimeSec = Math.round(question.time_limit - safeRemaining / 1000);

  // Ignore duplicate submissions for the same question in this attempt.
  const { data: existing } = await supabase
    .from("attempt_answers")
    .select("id")
    .eq("attempt_id", attemptId)
    .eq("question_id", questionId)
    .limit(1);

  if (!existing || existing.length === 0) {
    await supabase.from("attempt_answers").insert({
      attempt_id: attemptId,
      question_id: questionId,
      option_id: optionId,
      answer_time: answerTimeSec,
      points,
      is_correct: isCorrect,
    });
  }

  return { isCorrect, points, correctOptionId: correctOption?.id ?? null };
}

export interface FinishResult {
  totalScore: number;
  rank: number;
  totalParticipants: number;
}

/** Finalizes the attempt: totals score/time and computes leaderboard rank. */
export async function finishAttempt(attemptId: string): Promise<FinishResult> {
  const supabase = createAdminClient();

  const { data: answers } = await supabase
    .from("attempt_answers")
    .select("points, answer_time")
    .eq("attempt_id", attemptId);

  const totalScore = (answers ?? []).reduce((s, a) => s + a.points, 0);
  const totalTime = (answers ?? []).reduce((s, a) => s + a.answer_time, 0);

  const { data: attempt } = await supabase
    .from("attempts")
    .update({ total_score: totalScore, total_time: totalTime, completed: true })
    .eq("id", attemptId)
    .select("quiz_id")
    .single();

  let rank = 1;
  let totalParticipants = 1;
  if (attempt) {
    const { count: better } = await supabase
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("quiz_id", attempt.quiz_id)
      .eq("completed", true)
      .gt("total_score", totalScore);
    rank = (better ?? 0) + 1;

    const { count: total } = await supabase
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("quiz_id", attempt.quiz_id)
      .eq("completed", true);
    totalParticipants = total ?? 1;
  }

  return { totalScore, rank, totalParticipants };
}
