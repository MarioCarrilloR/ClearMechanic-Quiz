import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import type { Attempt, Quiz } from "@/lib/types";

function csvCell(value: string | number | null | undefined): string {
  const s = String(value ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.revoked || (user.role !== "admin" && user.role !== "master")) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const supabase = createClient();
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("title")
    .eq("id", params.id)
    .single<Pick<Quiz, "title">>();

  const { data: attempts } = await supabase
    .from("attempts")
    .select("*")
    .eq("quiz_id", params.id)
    .order("total_score", { ascending: false });

  const rows = (attempts ?? []) as Attempt[];

  // Correct-answer count per attempt + total questions in the quiz.
  const { count: totalQuestions } = await supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("quiz_id", params.id);

  const attemptIds = rows.map((a) => a.id);
  const { data: answers } = attemptIds.length
    ? await supabase
        .from("attempt_answers")
        .select("attempt_id, is_correct")
        .in("attempt_id", attemptIds)
    : { data: [] };
  const correctByAttempt: Record<string, number> = {};
  for (const a of answers ?? []) {
    if (a.is_correct) correctByAttempt[a.attempt_id] = (correctByAttempt[a.attempt_id] ?? 0) + 1;
  }

  const header = [
    "Nombre",
    "Apellido",
    "Correo",
    "Puntaje total",
    "Respuestas correctas",
    "Total preguntas",
    "Tiempo total (s)",
    "Completado",
    "Fecha",
  ];

  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((a) =>
      [
        a.participant_first_name,
        a.participant_last_name,
        a.participant_email,
        a.total_score,
        correctByAttempt[a.id] ?? 0,
        totalQuestions ?? 0,
        a.total_time,
        a.completed ? "Sí" : "No",
        new Date(a.created_at).toISOString(),
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const csv = "﻿" + lines.join("\r\n"); // BOM for Excel UTF-8
  const safeTitle = (quiz?.title ?? "quiz").replace(/[^a-z0-9]+/gi, "_").toLowerCase();

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="resultados_${safeTitle}.csv"`,
    },
  });
}
