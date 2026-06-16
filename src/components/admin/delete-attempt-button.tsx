"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { deleteAttempt } from "@/actions/attempts";

/**
 * Deletes a participant attempt with a two-click confirmation.
 * If `redirectTo` is set, navigates there after deletion; otherwise refreshes.
 */
export function DeleteAttemptButton({
  attemptId,
  redirectTo,
  size = "sm",
}: {
  attemptId: string;
  redirectTo?: string;
  size?: "sm" | "default";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  function remove() {
    start(async () => {
      try {
        await deleteAttempt(attemptId);
        toast({ title: "Participante eliminado" });
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  if (!confirm) {
    return (
      <Button size={size} variant="ghost" onClick={() => setConfirm(true)}>
        Eliminar
      </Button>
    );
  }

  return (
    <span className="flex gap-1">
      <Button size={size} variant="destructive" disabled={pending} onClick={remove}>
        Confirmar
      </Button>
      <Button size={size} variant="ghost" onClick={() => setConfirm(false)}>
        Cancelar
      </Button>
    </span>
  );
}
