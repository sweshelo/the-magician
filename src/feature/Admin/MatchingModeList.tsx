'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  deleteMatchingMode,
  restoreMatchingMode,
  setMatchingModeEnabled,
  type AdminMatchingMode,
  type MatchingModeMutationResult,
} from '@/actions/matching-modes';
import type { CardRestriction, MatchingModeDefinition } from '@/submodule/suit/types';
import {
  getRuleModifierDefinition,
  isDebugActionAllowed,
  isDebugRevealEnabled,
} from '@/submodule/suit/matching';

function describeCardRestriction(restriction: CardRestriction): string {
  switch (restriction.type) {
    case 'version':
      return `version ${restriction.operator} ${restriction.value}`;
    case 'and':
      return restriction.conditions.map(describeCardRestriction).join(' かつ ');
    case 'or':
      return `(${restriction.conditions.map(describeCardRestriction).join(' または ')})`;
    case 'not':
      return `not (${describeCardRestriction(restriction.condition)})`;
  }
}

function describeRegulation(definition: MatchingModeDefinition): string {
  const parts: string[] = [];
  if (definition.cardRestriction) parts.push(describeCardRestriction(definition.cardRestriction));
  for (const restriction of definition.deckRestrictions) {
    parts.push(`同名${restriction.max}枚まで`);
  }
  return parts.length > 0 ? parts.join(' / ') : '制限なし';
}

function StatusBadge({ mode }: { mode: AdminMatchingMode }) {
  if (mode.deletedAt) return <span className="text-xs text-gray-500">削除済み</span>;
  if (mode.parseError) return <span className="text-xs text-red-400">定義エラー</span>;
  if (!mode.enabled) return <span className="text-xs text-yellow-400">停止中</span>;
  return <span className="text-xs text-green-400">受付中</span>;
}

export function MatchingModeList({ modes }: { modes: AdminMatchingMode[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);

  const run = async (id: string, action: () => Promise<MatchingModeMutationResult>) => {
    setError(null);
    setBusyId(id);
    const result = await action();
    setBusyId(null);
    if (!result.success) {
      setError(result.message);
      return;
    }
    router.refresh();
  };

  const visibleModes = modes.filter(mode => showDeleted || !mode.deletedAt);
  const deletedCount = modes.filter(mode => mode.deletedAt).length;

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-red-900 border border-red-600 text-red-200 rounded-md">{error}</div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">
          変更はゲームサーバに30秒ほどで反映されます。対戦中のゲームには影響しません。
        </p>
        <div className="flex items-center gap-4">
          {deletedCount > 0 && (
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={showDeleted}
                onChange={e => setShowDeleted(e.target.checked)}
              />
              削除済みも表示（{deletedCount}件）
            </label>
          )}
          <Link
            href="/admin/modes/new"
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
          >
            モードを追加
          </Link>
        </div>
      </div>

      <div className="bg-gray-800 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-400 border-b border-gray-700">
              <th className="px-4 py-3">順</th>
              <th className="px-4 py-3">ID / 表示名</th>
              <th className="px-4 py-3">状態</th>
              <th className="px-4 py-3">デッキレギュレーション</th>
              <th className="px-4 py-3">特殊ルール・設定</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {visibleModes.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  モードがありません
                </td>
              </tr>
            )}
            {visibleModes.map(mode => {
              const definition = mode.definition;
              const busy = busyId === mode.id;
              return (
                <tr key={mode.id} className="border-b border-gray-700 text-gray-200 align-top">
                  <td className="px-4 py-3">{mode.sortOrder}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{mode.displayName}</div>
                    <div className="text-xs text-gray-500 font-mono">{mode.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge mode={mode} />
                  </td>
                  <td className="px-4 py-3">
                    {definition ? (
                      describeRegulation(definition)
                    ) : (
                      <span className="text-red-400">{mode.parseError}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    {definition?.ruleModifiers.map(modifier => (
                      <div key={modifier.id}>
                        {getRuleModifierDefinition(modifier.id)?.label ?? modifier.id}
                      </div>
                    ))}
                    {definition && !definition.consumesCredit && (
                      <div className="text-blue-300">プレイ回数を消費しない</div>
                    )}
                    {definition && isDebugActionAllowed(definition.rule) && (
                      <div className="text-red-400">デバッグ操作あり（統計除外）</div>
                    )}
                    {definition &&
                      !isDebugActionAllowed(definition.rule) &&
                      isDebugRevealEnabled(definition.rule) && (
                        <div className="text-yellow-400">デバッグ情報公開あり</div>
                      )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {mode.deletedAt ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => run(mode.id, () => restoreMatchingMode(mode.id))}
                          className="px-3 py-1 bg-gray-700 rounded-md hover:bg-gray-600 disabled:opacity-50"
                        >
                          復元
                        </button>
                      ) : (
                        <>
                          <Link
                            href={`/admin/modes/${mode.id}`}
                            className="px-3 py-1 bg-gray-700 rounded-md hover:bg-gray-600"
                          >
                            編集
                          </Link>
                          <Link
                            href={`/admin/modes/new?from=${mode.id}`}
                            className="px-3 py-1 bg-gray-700 rounded-md hover:bg-gray-600"
                          >
                            複製
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              run(mode.id, () => setMatchingModeEnabled(mode.id, !mode.enabled))
                            }
                            className="px-3 py-1 bg-gray-700 rounded-md hover:bg-gray-600 disabled:opacity-50"
                          >
                            {mode.enabled ? '停止' : '再開'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (
                                !window.confirm(
                                  `モード「${mode.displayName}」を削除しますか？\n待機中のプレイヤーはキューから外されます。`
                                )
                              )
                                return;
                              void run(mode.id, () => deleteMatchingMode(mode.id));
                            }}
                            className="px-3 py-1 bg-red-800 rounded-md hover:bg-red-700 disabled:opacity-50"
                          >
                            削除
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
