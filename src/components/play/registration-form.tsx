"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface Participant {
  first_name: string;
  last_name: string;
  email: string;
}

export function RegistrationForm({
  title,
  description,
  questionCount,
  loading,
  error,
  onSubmit,
}: {
  title: string;
  description: string | null;
  questionCount: number;
  loading: boolean;
  error: string | null;
  onSubmit: (p: Participant) => void;
}) {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!first.trim() || !last.trim() || !email.trim()) return;
    onSubmit({ first_name: first, last_name: last, email });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription>
          {description || "Completa tus datos para comenzar."} · {questionCount} preguntas
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="first">Nombre *</Label>
              <Input id="first" value={first} onChange={(e) => setFirst(e.target.value)} />
              {touched && !first.trim() && (
                <p className="text-xs text-destructive">Requerido</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="last">Apellido *</Label>
              <Input id="last" value={last} onChange={(e) => setLast(e.target.value)} />
              {touched && !last.trim() && <p className="text-xs text-destructive">Requerido</p>}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Correo electrónico *</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {touched && !email.trim() && <p className="text-xs text-destructive">Requerido</p>}
          </div>

          {error && (
            <p className="rounded-md bg-destructive/20 p-3 text-sm text-destructive-foreground">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Cargando..." : "Comenzar"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
