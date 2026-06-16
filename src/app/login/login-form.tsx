"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";

export function LoginForm({
  redirectTo,
  error,
  signedInButNotAdmin,
}: {
  redirectTo: string;
  error?: string;
  signedInButNotAdmin: boolean;
}) {
  const supabase = createClient();
  const { toast } = useToast();
  const [showAdmin, setShowAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(redirectTo)}`,
      },
    });
    if (error) {
      setLoading(false);
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast({ variant: "destructive", title: "Acceso denegado", description: error.message });
      return;
    }
    window.location.href = redirectTo;
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Iniciar sesión</CardTitle>
        <CardDescription>Accede para administrar tus quizzes.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error === "forbidden" && (
          <p className="rounded-md bg-destructive/20 p-3 text-sm text-destructive-foreground">
            No tienes permisos de administrador. Pide al Usuario Maestro que te asigne el rol.
          </p>
        )}
        {signedInButNotAdmin && !error && (
          <p className="rounded-md bg-secondary p-3 text-sm">
            Tu cuenta está registrada como participante. Solicita acceso de administrador.
          </p>
        )}

        <Button onClick={signInWithGoogle} disabled={loading} className="w-full" size="lg">
          <GoogleIcon />
          Continuar con Google
        </Button>

        {!showAdmin ? (
          <button
            type="button"
            onClick={() => setShowAdmin(true)}
            className="block w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            Acceso administrativo
          </button>
        ) : (
          <form onSubmit={signInWithPassword} className="space-y-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">Acceso exclusivo del Usuario Maestro.</p>
            <div className="space-y-1.5">
              <Label htmlFor="email">Correo</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" variant="secondary" disabled={loading} className="w-full">
              Entrar
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}
