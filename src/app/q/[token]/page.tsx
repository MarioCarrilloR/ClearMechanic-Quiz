import { createAdminClient } from "@/lib/supabase/admin";
import { Logo } from "@/components/logo";
import { QuizPlayer } from "@/components/play/quiz-player";
import type { Quiz } from "@/lib/types";

export const dynamic = "force-dynamic";

function statusMessage(quiz: Quiz, questionCount: number): string | null {
  const now = Date.now();
  if (quiz.archived) return "Este quiz no está disponible.";
  if (questionCount === 0) return "Este quiz todavía no tiene preguntas.";
  if (quiz.starts_at && new Date(quiz.starts_at).getTime() > now)
    return `Este quiz comienza el ${new Date(quiz.starts_at).toLocaleDateString("es")}.`;
  if (quiz.expires_at && new Date(quiz.expires_at).getTime() < now)
    return "Este quiz ya expiró.";
  return null;
}

export default async function PublicQuizPage({ params }: { params: { token: string } }) {
  const supabase = createAdminClient();
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("*")
    .eq("share_token", params.token)
    .single<Quiz>();

  if (!quiz) {
    return (
      <Shell>
        <h1 className="text-2xl font-bold">Quiz no encontrado</h1>
        <p className="mt-2 text-muted-foreground">El link no es válido o el quiz fue eliminado.</p>
      </Shell>
    );
  }

  const { count } = await supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("quiz_id", quiz.id);
  const questionCount = count ?? 0;

  const blocked = statusMessage(quiz, questionCount);
  if (blocked) {
    return (
      <Shell>
        <h1 className="text-2xl font-bold">{quiz.title}</h1>
        <p className="mt-3 rounded-md bg-secondary p-4 text-muted-foreground">{blocked}</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <QuizPlayer
        token={params.token}
        title={quiz.title}
        description={quiz.description}
        coverImageUrl={quiz.cover_image_url}
        questionCount={questionCount}
      />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="quiz-gradient flex min-h-screen flex-col items-center px-4 py-8">
      <Logo className="mb-8" />
      <div className="w-full max-w-2xl">{children}</div>
    </main>
  );
}
