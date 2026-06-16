import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { redirect?: string; error?: string };
}) {
  const user = await getCurrentUser();
  if (user && !user.revoked && (user.role === "admin" || user.role === "master")) {
    redirect(searchParams.redirect || "/admin");
  }

  return (
    <main className="quiz-gradient flex min-h-screen flex-col items-center justify-center px-6">
      <Logo className="mb-8 text-2xl" />
      <LoginForm
        redirectTo={searchParams.redirect || "/admin"}
        error={searchParams.error}
        signedInButNotAdmin={!!user}
      />
    </main>
  );
}
