import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  const isAdmin = user && (user.role === "admin" || user.role === "master");

  return (
    <main className="quiz-gradient flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Logo className="mb-8 text-2xl" />
      <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">
        Aprende jugando con <span className="text-primary">ClearMechanic Quiz</span>
      </h1>
      <p className="mt-4 max-w-xl text-muted-foreground">
        Crea quizzes interactivos estilo Kahoot para tu equipo. Cada participante responde a su
        propio ritmo, gana puntos por velocidad y compite en el leaderboard.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {isAdmin ? (
          <Button asChild size="lg">
            <Link href="/admin">Ir al panel de administración</Link>
          </Button>
        ) : (
          <Button asChild size="lg">
            <Link href="/login">Iniciar sesión</Link>
          </Button>
        )}
      </div>
      <p className="mt-10 text-sm text-muted-foreground">
        ¿Tienes un link de quiz? Ábrelo directamente para participar.
      </p>
    </main>
  );
}
