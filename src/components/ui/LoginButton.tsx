// 1. コアライブラリ
import { useEffect, useState } from 'react';

// 2. 型定義 (Type Imports)
import type { Session } from '@supabase/supabase-js';
import type { FC } from 'react';

// 3. サードパーティライブラリ (※ 無し)

// 4. プロジェクト内のモジュール / エイリアスパス
import { supabase } from '../../lib/supabase';

// 5. 相対パスによるインポート

// 6. スタイルシート / アセット
import styles from './LoginButton.module.css';

const LoginButton: FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async () => {
    const email = window.prompt('ログイン用メールアドレスを入力してください');
    if (!email) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);

    if (error) {
      alert(`ログイン送信に失敗しました: ${error.message}`);
      return;
    }
    alert('ログインリンクを送信しました。メールを確認してください。');
  };

  const handleLogout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
  };

  if (session) {
    return (
      <button
        type="button"
        className={styles.loginButton}
        onClick={handleLogout}
        disabled={loading}
      >
        ログアウト
      </button>
    );
  }

  return (
    <button
      type="button"
      className={styles.loginButton}
      onClick={handleLogin}
      disabled={loading}
    >
      {loading ? '送信中...' : 'ログイン'}
    </button>
  );
};

export default LoginButton;
