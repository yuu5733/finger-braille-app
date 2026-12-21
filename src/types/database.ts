/**
 * 練習ログのレコードを表すインターフェース。
 */
export interface PracticeLog {
  id: string;
  user_id: string;
  mode: string;
  score: number;
  duration_sec: number;
  created_at: string;
}

/**
 * 練習ログ新規作成時の入力データ。
 */
export interface CreatePracticeLogInput {
  mode: string;
  score: number;
  duration_sec: number;
}

/**
 * 練習ログのモード定義。
 * マジックストリングを避けるため `as const` でリテラル型に固定する。
 */
export const PRACTICE_LOG_MODES = {
  PRACTICE: 'practice',
  GAME: 'game',
} as const;

/**
 * 練習ログのモードを表すユニオン型（'practice' | 'game'）。
 * `PRACTICE_LOG_MODES` に値を追加すると自動で追従する。
 */
export type PracticeLogMode =
  (typeof PRACTICE_LOG_MODES)[keyof typeof PRACTICE_LOG_MODES];

/**
 * モード値と表示用日本語ラベルの対応表。
 * `Record<PracticeLogMode, string>` により、モード追加時の定義漏れを型エラーで防ぐ。
 */
export const PRACTICE_LOG_MODE_LABELS: Record<PracticeLogMode, string> = {
  practice: '練習',
  game: 'ゲーム',
};

/**
 * モード文字列を表示用ラベルに変換する。
 * APIレスポンスなど型が `string` の入力を想定し、未定義の値はそのまま返す。
 *
 * @param mode - 変換対象のモード文字列
 * @returns 対応する日本語ラベル。未定義のモードの場合は `mode` をそのまま返す
 */
export function getPracticeLogModeLabel(mode: string): string {
  if (
    mode === PRACTICE_LOG_MODES.PRACTICE ||
    mode === PRACTICE_LOG_MODES.GAME
  ) {
    return PRACTICE_LOG_MODE_LABELS[mode];
  }
  return mode;
}
