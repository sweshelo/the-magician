'use client';

import { useCallback, useMemo } from 'react';
import { Button } from '@/component/interface/button';
import { useDeck } from '@/hooks/deck';
import type { MatchingMode, MatchingModeDefinition } from '@/submodule/suit/types';
import master from '@/submodule/suit/catalog/catalog';
import { validateDeckForMode } from '@/submodule/suit/matching';
import { Tooltip } from 'react-tooltip';
import { getModeTags, MODE_TAG_CLASSES } from './modeTag';

interface Props {
  modes: MatchingModeDefinition[];
  modesLoaded: boolean;
  onSelectMode: (mode: MatchingMode) => void;
  onCancel: () => void;
  isLoading: boolean;
  queueCounts: Record<MatchingMode, number>;
  activeGames: number;
}

// インジケータの色を決定
const getIndicatorColor = (isValid: boolean, queueCount: number): string => {
  if (queueCount > 0) {
    return isValid ? 'bg-green-500' : 'bg-orange-500';
  }
  return isValid ? 'bg-gray-400' : 'bg-red-500';
};

// インジケータのツールチップを決定
const getIndicatorTooltip = (isValid: boolean, queueCount: number): string => {
  if (!isValid) return 'デッキ条件不適合';
  if (queueCount > 0) return `待機中: ${queueCount}人`;
  return '待機中: 0人';
};

export const ModeSelector = ({
  modes,
  modesLoaded,
  onSelectMode,
  onCancel,
  isLoading,
  queueCounts,
  activeGames,
}: Props) => {
  const { mainDeck, isLoading: isDeckLoading } = useDeck();

  // サーバと同じ判定（suit の validateDeckForMode）でデッキが条件を満たすか調べる
  const deckErrors = useMemo<Record<MatchingMode, string | null>>(() => {
    const result: Record<MatchingMode, string | null> = {};
    for (const mode of modes) {
      if (!mainDeck) {
        result[mode.id] = 'メインデッキが設定されていません';
        continue;
      }
      const validation = validateDeckForMode(mode, mainDeck, cardId => master.get(cardId));
      result[mode.id] = validation.valid ? null : (validation.errors[0]?.message ?? '条件不適合');
    }
    return result;
  }, [mainDeck, modes]);

  const handleSelectMode = useCallback(
    (mode: MatchingMode) => {
      if (!mainDeck) return;
      if (deckErrors[mode] !== null) return;
      onSelectMode(mode);
    },
    [mainDeck, deckErrors, onSelectMode]
  );

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-700 text-center">マッチングモード選択</h3>

      {!mainDeck && !isDeckLoading && (
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-yellow-700 text-sm">
            メインデッキが設定されていません。デッキ編集画面でメインデッキを設定してください。
          </p>
        </div>
      )}

      <div className="text-center text-gray-400">現在{activeGames}組が対戦中です</div>

      <div className="grid grid-cols-1 gap-3">
        {modesLoaded && modes.length === 0 && (
          <p className="text-center text-sm text-gray-500">現在受け付けているモードはありません</p>
        )}
        {!modesLoaded && (
          <p className="text-center text-sm text-gray-500">モードを読み込んでいます...</p>
        )}
        {modes.map(modeDefinition => {
          const { id: mode, displayName: label, description } = modeDefinition;
          const tags = getModeTags(modeDefinition);
          const deckError = deckErrors[mode] ?? null;
          const isValid = deckError === null;
          const queueCount = queueCounts[mode] ?? 0;
          const isDisabled = !mainDeck || !isValid || isLoading || isDeckLoading;
          const isDeckInvalid = !!mainDeck && !isValid;

          return (
            <button
              key={mode}
              onClick={() => handleSelectMode(mode)}
              disabled={isDisabled}
              className={`
                relative p-4 rounded-lg border-2 text-left transition-all
                ${
                  isDisabled
                    ? 'bg-gray-50 border-gray-200 opacity-60'
                    : 'bg-white border-gray-300 hover:border-indigo-500 hover:shadow-md cursor-pointer'
                }
              `}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center justify-start">
                    <div className="font-medium text-gray-800">{label}</div>
                    {tags.map(tag => (
                      <div
                        key={tag.text}
                        className={`ml-2 px-1 rounded-sm text-xs border-2 ${MODE_TAG_CLASSES[tag.color]}`}
                      >
                        {tag.text}
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{description}</p>
                </div>
                <div
                  className={`
                    w-5 h-5 rounded-full flex-shrink-0 ml-3
                    ${getIndicatorColor(isValid, queueCount)}
                  `}
                  title={getIndicatorTooltip(isValid, queueCount)}
                  data-tooltip-id={`mode-${mode}`}
                />
                <Tooltip id={`mode-${mode}`}>
                  {isDeckInvalid && (
                    <>
                      デッキが条件を満たしていません: {deckError}
                      <br />
                    </>
                  )}
                  {queueCount > 0
                    ? 'マッチング待ちのプレイヤーがいます！'
                    : 'マッチング待ちのプレイヤーはいません'}
                </Tooltip>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isLoading}>
          キャンセル
        </Button>
      </div>
    </div>
  );
};
