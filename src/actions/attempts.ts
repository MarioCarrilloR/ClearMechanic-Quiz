"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Deletes a participant attempt (and its answers via ON DELETE CASCADE).
 * Uses the service-role client because attempts have no RLS delete policy.
 */
export async function deleteAttempt(attemptId: string): Promise<{ quizId: string | null }> {
  await requireAdmin();
  const admin = createAdminClient();

  const { data: attempt } = await admin
    .from("attempts")
    .select("quiz_id")
    .eq("id", attemptId)
    .single();

  const { error } = await admin.from("attempts").delete().eq("id", attemptId);
  if (error) throw new Error(error.message);

  const quizId = (attempt?.quiz_id as string | undefined) ?? null;
  if (quizId) revalidatePath(`/admin/results/${quizId}`);
  revalidatePath("/admin/participants");
  return { quizId };
}
