// 1. コアライブラリ
import { useCallback, useEffect, useState } from 'react';

// 2. 型定義 (Type Imports)
import type { Session } from '@supabase/supabase-js';
import type { CreatePracticeLogInput, PracticeLog } from '../types/database';

// 4. プロジェクト内のモジュール / エイリアスパス
import { supabase } from '../lib/supabase';

export const usePracticeLogs = (limit = 10) => {
  const [session, setSession] = useState<Session | null>(null);
  const [logs, setLogs] = useState<PracticeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(
    async (activeSession: Session | null) => {
      if (!activeSession) {
        setLogs([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('practice_logs')
        .select('id, user_id, mode, score, duration_sec, created_at')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fetchError) {
        setError(toJapaneseErrorMessage(fetchError.message));
        setLogs([]);
      } else {
        setLogs(data ?? []);
      }
      setLoading(false);
    },
    [limit]
  );

  const toJapaneseErrorMessage = (message: string): string => {
    if (message.includes('permission denied')) {
      return '記録へのアクセス権限がありません。ログイン状態と権限設定を確認してください。';
    }
    if (message.includes('JWT') || message.includes('session')) {
      return 'セッションの有効期限が切れているか、未ログインです。再ログインしてください。';
    }
    if (message.includes('violates check constraint')) {
      return 'スコアまたは時間の入力値が不正です。0以上の数値を入力してください。';
    }
    return `通信エラーが発生しました（${message}）。`;
  };

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      void fetchLogs(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      void fetchLogs(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchLogs]);

  const saveLog = useCallback(
    async (input: CreatePracticeLogInput): Promise<boolean> => {
      if (!session) {
        setError('成績を保存するにはログインしてください。');
        return false;
      }

      setSaving(true);
      setError(null);

      const { error: insertError } = await supabase
        .from('practice_logs')
        .insert({
          user_id: session.user.id,
          mode: input.mode,
          score: input.score,
          duration_sec: input.duration_sec,
        });

      setSaving(false);

      if (insertError) {
        setError(toJapaneseErrorMessage(insertError.message));
        return false;
      }

      await fetchLogs(session);
      return true;
    },
    [fetchLogs, session]
  );

  return {
    session,
    isAuthenticated: Boolean(session),
    logs,
    loading,
    saving,
    error,
    refresh: () => fetchLogs(session),
    saveLog,
  };
};
