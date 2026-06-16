import { createClient } from "@/lib/supabase/server";
import { BankManager } from "@/components/admin/bank-manager";
import type { QuestionWithOptions } from "@/lib/types";

export default async function BankPage() {
  const supabase = createClient();
  const { data } = await supabase
    .from("questions")
    .select("*, options(*)")
    .eq("in_bank", true)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Banco de preguntas</h1>
        <p className="text-sm text-muted-foreground">
          Todas las preguntas creadas se guardan aquí y pueden reutilizarse en cualquier quiz.
        </p>
      </div>
      <BankManager initialQuestions={(data ?? []) as QuestionWithOptions[]} />
    </div>
  );
}
