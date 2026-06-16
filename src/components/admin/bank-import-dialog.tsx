"use client";

import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { importFromBank } from "@/actions/questions";
import type { Question } from "@/lib/types";

export function BankImportDialog({
  quizId,
  onImported,
}: {
  quizId: string;
  onImported: () => void;
}) {
  const supabase = createClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<Question[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      let query = supabase
        .from("questions")
        .select("*")
        .eq("in_bank", true)
        .order("created_at", { ascending: false })
        .limit(100);
      if (search.trim()) query = query.ilike("prompt", `%${search.trim()}%`);
      if (category.trim()) query = query.ilike("category", `%${category.trim()}%`);
      const { data } = await query;
      if (active) setItems((data ?? []) as Question[]);
    })();
    return () => {
      active = false;
    };
  }, [open, search, category, supabase]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function doImport() {
    if (selected.size === 0) return;
    start(async () => {
      try {
        await importFromBank(quizId, Array.from(selected));
        toast({ title: `${selected.size} pregunta(s) importada(s)` });
        setSelected(new Set());
        setOpen(false);
        onImported();
      } catch (e) {
        toast({ variant: "destructive", title: "Error", description: (e as Error).message });
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Importar del banco
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Banco de preguntas</DialogTitle>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            placeholder="Buscar por texto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Input
            placeholder="Categoría"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="max-w-[160px]"
          />
        </div>
        <div className="max-h-[50vh] space-y-2 overflow-y-auto">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No hay preguntas que coincidan.
            </p>
          ) : (
            items.map((q) => (
              <label
                key={q.id}
                className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 hover:bg-secondary/50"
              >
                <input
                  type="checkbox"
                  checked={selected.has(q.id)}
                  onChange={() => toggle(q.id)}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{q.prompt}</p>
                  <div className="mt-1 flex gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">
                      {q.type === "truefalse" ? "V/F" : "Opción múltiple"}
                    </Badge>
                    {q.category && <span>{q.category}</span>}
                    <span>· {q.time_limit}s</span>
                  </div>
                </div>
              </label>
            ))
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button disabled={pending || selected.size === 0} onClick={doImport}>
            Importar ({selected.size})
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
