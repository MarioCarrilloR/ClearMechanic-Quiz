export type UserRole = "master" | "admin" | "participant";
export type QuestionType = "multiple" | "truefalse";

export interface AppUser {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole;
  revoked: boolean;
  created_at: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  cover_image_url: string | null;
  created_by: string | null;
  starts_at: string | null;
  expires_at: string | null;
  allow_retries: boolean;
  archived: boolean;
  share_token: string;
  created_at: string;
}

export interface Question {
  id: string;
  quiz_id: string | null;
  prompt: string;
  type: QuestionType;
  image_url: string | null;
  time_limit: number;
  position: number;
  in_bank: boolean;
  category: string | null;
  created_at: string;
}

export interface Option {
  id: string;
  question_id: string;
  text: string;
  is_correct: boolean;
  position: number;
}

export interface QuestionWithOptions extends Question {
  options: Option[];
}

export interface Attempt {
  id: string;
  quiz_id: string;
  participant_first_name: string;
  participant_last_name: string;
  participant_email: string;
  total_score: number;
  total_time: number;
  completed: boolean;
  created_at: string;
}

export interface AttemptAnswer {
  id: string;
  attempt_id: string;
  question_id: string;
  option_id: string | null;
  answer_time: number;
  points: number;
  is_correct: boolean;
}

/** Question shape sent to the participant — correctness is stripped out. */
export interface PublicQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  image_url: string | null;
  time_limit: number;
  position: number;
  options: { id: string; text: string; position: number }[];
}
