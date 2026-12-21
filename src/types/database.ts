export interface PracticeLog {
  id: string;
  user_id: string;
  mode: string;
  score: number;
  duration_sec: number;
  created_at: string;
}

export interface CreatePracticeLogInput {
  mode: string;
  score: number;
  duration_sec: number;
}
