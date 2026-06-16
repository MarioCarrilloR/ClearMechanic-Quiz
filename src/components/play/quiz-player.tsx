"use client";

import { useState } from "react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RegistrationForm, type Participant } from "@/components/play/registration-form";
import { QuestionView } from "@/components/play/question-view";
import { ResultsView } from "@/components/play/results-view";
import {
  startAttempt,
  submitAnswer,
  finishAttempt,
  type FinishResult,
} from "@/actions/participant";
import type { PublicQuestion } from "@/lib/types";

type Phase = "register" | "welcome" | "playing" | "finished";

export function QuizPlayer({
  token,
  title,
  description,
  coverImageUrl,
  questionCount,
}: {
  token: string;
  title: string;
  description: string | null;
  coverImageUrl: string | null;
  questionCount: number;
}) {
  const [phase, setPhase] = useState<Phase>("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [attemptId, setAttemptId] = useState<string>("");
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [finish, setFinish] = useState<FinishResult | null>(null);

  async function register(p: Participant) {
    setLoading(true);
    setError(null);
    try {
      const res = await startAttempt(token, p);
      setAttemptId(res.attemptId);
      setQuestions(res.questions);
      setParticipant(p);
      setPhase("welcome");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function next() {
    if (current < questions.length - 1) {
      setCurrent((c) => c + 1);
    } else {
      setLoading(true);
      const res = await finishAttempt(attemptId);
      setFinish(res);
      setPhase("finished");
      setLoading(false);
    }
  }

  if (phase === "register") {
    return (
      <RegistrationForm
        title={title}
        description={description}
        questionCount={questionCount}
        loading={loading}
        error={error}
        onSubmit={register}
      />
    );
  }

  if (phase === "welcome") {
    return (
      <Card className="text-center">
        {coverImageUrl && (
          <div className="relative h-44 w-full overflow-hidden rounded-t-xl">
            <Image src={coverImageUrl} alt="" fill className="object-cover" />
          </div>
        )}
        <CardHeader>
          <CardTitle className="text-2xl">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-muted-foreground">
            {questions.length} preguntas te esperan. Responde rápido para ganar más puntos.
          </p>
          <Button size="lg" className="w-full" onClick={() => setPhase("playing")}>
            ¡Empezar!
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (phase === "playing") {
    const q = questions[current];
    return (
      <QuestionView
        key={q.id}
        question={q}
        index={current}
        total={questions.length}
        onAnswer={(optionId, remainingMs) => submitAnswer(attemptId, q.id, optionId, remainingMs)}
        onNext={next}
      />
    );
  }

  return <ResultsView name={participant?.first_name ?? ""} result={finish!} />;
}
