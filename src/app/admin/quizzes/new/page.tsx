import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuizForm } from "@/components/admin/quiz-form";

export default function NewQuizPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Nuevo quiz</h1>
      <Card>
        <CardHeader>
          <CardTitle>Detalles del quiz</CardTitle>
        </CardHeader>
        <CardContent>
          <QuizForm />
        </CardContent>
      </Card>
    </div>
  );
}
