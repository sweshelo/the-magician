import { cache } from 'react';
import { getMatchingModeNames } from '@/actions/matching-modes';

/** 1回のリクエスト内ではモード名の取得を1回にまとめる */
const getModeNames = cache(getMatchingModeNames);

/**
 * 対戦履歴などで、モード ID の代わりに表示名を出す（サーバーコンポーネント）
 * 削除済みのモードも表示名を引ける。見つからなければ ID をそのまま出す
 */
export async function MatchingModeLabel({
  mode,
  className = 'text-xs text-gray-600',
}: {
  mode: string | null;
  className?: string;
}) {
  if (!mode) return <span className="text-gray-400 text-xs">-</span>;
  const names = await getModeNames();
  return (
    <span className={className} title={mode}>
      {names[mode] ?? mode}
    </span>
  );
}
