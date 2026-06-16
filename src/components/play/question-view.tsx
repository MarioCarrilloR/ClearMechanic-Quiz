"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Timer } from "@/components/play/timer";
import { cn } from "@/lib/utils";
import type { PublicQuestion } from "@/lib/types";
import type { AnswerResult } from "@/actions/participant";

const COLORS = ["bg-answer-red", "bg-answer-blue", "bg-answer-yellow", "bg-answer-green"];

export function QuestionView({
  question,
  index,
  total,
  onAnswer,
  onNext,
}: {
  question: PublicQuestion;
  index: number;
  total: number;
  onAnswer: (optionId: string | null, remainingMs: number) => Promise<AnswerResult>;
  onNext: () => void;
}) {
  const remainingRef = useRef<number>(question.time_limit * 1000);
  const [locked, setLocked] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function answer(optionId: string | null) {
    if (locked) return;
    setLocked(true);
    setChosen(optionId);
    setSubmitting(true);
    const remaining = optionId ? remainingRef.current : 0;
    try {
      const res = await onAnswer(optionId, remaining);
      setResult(res);
    } finally {
      setSubmitting(false);
    }
  }

  const isLast = index === total - 1;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-secondary px-3 py-1 text-sm font-medium">
          Pregunta {index + 1} / {total}
        </span>
        {!locked && (
          <Timer
            seconds={question.time_limit}
            remainingRef={remainingRef}
            paused={locked}
            onExpire={() => answer(null)}
          />
        )}
      </div>

      <div className="rounded-xl bg-card p-6 text-center">
        <h2 className="text-xl font-bold sm:text-2xl">{question.prompt}</h2>
        {question.image_url && (
          <div className="relative mx-auto mt-4 h-48 w-full max-w-md overflow-hidden rounded-lg">
            <Image src={question.image_url} alt="" fill className="object-contain" />
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {question.options.map((opt, i) => {
          const isChosen = chosen === opt.id;
          const isCorrect = result?.correctOptionId === opt.id;
          const showCorrect = locked && isCorrect;
          const showWrong = locked && isChosen && !isCorrect;
          return (
            <button
              key={opt.id}
              disabled={locked}
              onClick={() => answer(opt.id)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl px-5 py-5 text-left text-lg font-semibold text-white transition-all",
                COLORS[i % 4],
                locked && !showCorrect && !showWrong && "opacity-40",
                showCorrect && "ring-4 ring-white",
                showWrong && "ring-4 ring-white/60"
              )}
            >
              <span>{opt.text}</span>
              {showCorrect && <Check className="h-6 w-6" />}
              {showWrong && <X className="h-6 w-6" />}
            </button>
          );
        })}
      </div>

      {locked && result && (
        <div className="space-y-3 text-center">
          <p
            className={cn(
              "text-xl font-bold",
              result.isCorrect ? "text-answer-green" : "text-answer-red"
            )}
          >
            {result.isCorrect ? `¡Correcto! +${result.points} pts` : "Incorrecto"}
          </p>
          <Button size="lg" onClick={onNext} disabled={submitting}>
            {isLast ? "Ver resultados" : "Siguiente"}
          </Button>
        </div>
      )}
    </div>
  );
}
