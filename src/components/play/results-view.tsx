"use client";

import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { FinishResult } from "@/actions/participant";

export function ResultsView({
  name,
  result,
}: {
  name: string;
  result: FinishResult;
}) {
  return (
    <Card className="text-center">
      <CardHeader>
        <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-primary/20">
          <Trophy className="h-8 w-8 text-primary" />
        </div>
        <CardTitle className="text-2xl">¡Bien hecho, {name}!</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">Tu puntaje</p>
          <p className="text-5xl font-extrabold text-primary">{result.totalScore}</p>
        </div>
        <div className="rounded-lg bg-secondary p-4">
          <p className="text-lg font-semibold">
            Posición #{result.rank} de {result.totalParticipants}
          </p>
          <p className="text-sm text-muted-foreground">en el leaderboard de este quiz</p>
        </div>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Cerrar
        </Button>
      </CardContent>
    </Card>
  );
}
