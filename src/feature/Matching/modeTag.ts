import type { MatchingModeDefinition, MatchingModeTagColor } from '@/submodule/suit/types';
import { isDebugActionAllowed, isDebugRevealEnabled } from '@/submodule/suit/matching';

/**
 * バッジの色ごとのクラス
 * Tailwind は動的に組み立てたクラス名を検出できないため、すべて静的に書く
 */
export const MODE_TAG_CLASSES: Record<MatchingModeTagColor, string> = {
  blue: 'border-blue-500 text-blue-500',
  green: 'border-green-500 text-green-500',
  red: 'border-red-500 text-red-500',
  yellow: 'border-yellow-500 text-yellow-600',
  purple: 'border-purple-500 text-purple-500',
  gray: 'border-gray-500 text-gray-500',
};

/** 管理者が設定したバッジに、ルールから自動で付けるバッジ（デバッグ設定）を加える */
export function getModeTags(
  mode: Pick<MatchingModeDefinition, 'tags' | 'rule'>
): { text: string; color: MatchingModeTagColor }[] {
  const tags = [...mode.tags];
  if (isDebugActionAllowed(mode.rule)) {
    tags.push({ text: 'デバッグ操作あり', color: 'red' });
  } else if (isDebugRevealEnabled(mode.rule)) {
    tags.push({ text: '情報公開あり', color: 'yellow' });
  }
  return tags;
}
