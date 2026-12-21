// 1. コアライブラリ
import { useState, type FC, type FormEvent } from 'react';

// 4. プロジェクト内のモジュール / エイリアスパス
import { usePracticeLogs } from '../../hooks/usePracticeLogs';

// 6. スタイルシート / アセット
import styles from './PracticeLogSection.module.css';

const PracticeLogSection: FC = () => {
  const { isAuthenticated, logs, loading, saving, error, saveLog } =
    usePracticeLogs(10);

  const [mode, setMode] = useState('basic');
  const [score, setScore] = useState(10);
  const [durationSec, setDurationSec] = useState(30);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);

    const ok = await saveLog({
      mode,
      score: Math.max(0, Number(score) || 0),
      duration_sec: Math.max(0, Number(durationSec) || 0),
    });

    if (ok) {
      setMessage('成績を保存しました。');
    }
  };

  return (
    <section className={styles.section} aria-label="練習記録">
      <h2 className={styles.heading}>練習記録（β）</h2>

      {!isAuthenticated ? (
        <p className={styles.notice}>
          ログインすると成績の保存と履歴表示ができます。右上の「ログイン」から認証してください。
        </p>
      ) : (
        <>
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.field}>
              モード
              <select
                className={styles.select}
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="basic">基本</option>
                <option value="dakuten">濁音・半濁音</option>
                <option value="yoon">拗音</option>
              </select>
            </label>

            <label className={styles.field}>
              スコア
              <input
                className={styles.input}
                type="number"
                min={0}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
              />
            </label>

            <label className={styles.field}>
              時間（秒）
              <input
                className={styles.input}
                type="number"
                min={0}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
              />
            </label>

            <button
              className={styles.submitButton}
              type="submit"
              disabled={saving}
            >
              {saving ? '保存中...' : '成績を記録'}
            </button>
          </form>

          {message && (
            <p className={styles.statusMessage} role="status">
              {message}
            </p>
          )}
          {error && (
            <p className={styles.errorMessage} role="alert">
              {error}
            </p>
          )}

          {loading ? (
            <p className={styles.notice}>読み込み中...</p>
          ) : logs.length === 0 ? (
            <p className={styles.notice}>まだ記録がありません。</p>
          ) : (
            <ul className={styles.list}>
              {logs.map((log) => (
                <li key={log.id} className={styles.item}>
                  <span className={styles.meta}>
                    <span>{log.mode}</span>
                    <span>{log.score}点</span>
                    <span>{log.duration_sec}秒</span>
                  </span>
                  <time className={styles.time} dateTime={log.created_at}>
                    {new Date(log.created_at).toLocaleString('ja-JP')}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
};

export default PracticeLogSection;
