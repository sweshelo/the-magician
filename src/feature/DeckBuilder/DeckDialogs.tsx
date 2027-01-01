'use client';

import { useDeck } from '@/hooks/deck';
import { DUPLICATE_DECK_TITLE, type DeckSaveTarget } from '@/type/deck';
import { useState } from 'react';

interface DeckSaveDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (target: DeckSaveTarget, isMainDeck: boolean) => Promise<void>;
  deck: string[];
  jokers?: string[];
}

export const DeckSaveDialog = ({
  isOpen,
  onClose,
  onSave,
  deck,
  jokers = [],
}: DeckSaveDialogProps) => {
  const { decks, saveDeck } = useDeck();
  const [title, setTitle] = useState('');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [saveMode, setSaveMode] = useState<DeckSaveTarget['mode']>('new');
  const [isMainDeck, setIsMainDeck] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const duplicateTitle = saveMode === 'new' && decks.some(d => d.title.trim() === title.trim());

  // デッキコピー・インポート用
  const [copyFeedback, setCopyFeedback] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');

  const handleClose = () => {
    // Reset states when closing
    setTitle('');
    setSelectedDeckId(null);
    setSaveMode('new');
    setIsMainDeck(false);
    setSaveError('');
    onClose();
  };

  const handleSave = async () => {
    if (isSaving || duplicateTitle) return;
    let target: DeckSaveTarget;
    if (saveMode === 'new') {
      if (!title.trim()) return;
      target = { mode: 'new', title: title.trim() };
    } else {
      if (!selectedDeckId) return;
      target = { mode: 'overwrite', id: selectedDeckId };
    }
    setIsSaving(true);
    setSaveError('');
    try {
      await onSave(target, isMainDeck);
      handleClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'デッキの保存に失敗しました。');
    } finally {
      setIsSaving(false);
    }
  };

  const handleImport = async () => {
    setImportError('');
    setImportSuccess('');

    // JSONパース
    let obj: { cards?: unknown; jokers?: unknown };
    try {
      obj = JSON.parse(importText);
    } catch {
      setImportError('JSONのパースに失敗しました');
      return;
    }

    // バリデーション
    if (!obj.cards || !Array.isArray(obj.cards)) {
      setImportError('cards配列が見つかりません');
      return;
    }
    if (!obj.cards.every((c: unknown) => typeof c === 'string')) {
      setImportError('cardsは文字列配列である必要があります');
      return;
    }
    if (obj.cards.length !== 40) {
      setImportError('デッキは40枚である必要があります');
      return;
    }

    // JOKER検証
    const importJokers = obj.jokers || [];
    if (!Array.isArray(importJokers)) {
      setImportError('jokersは配列である必要があります');
      return;
    }
    if (!importJokers.every((j: unknown) => typeof j === 'string')) {
      setImportError('jokersは文字列配列である必要があります');
      return;
    }
    if (importJokers.length > 2) {
      setImportError('JOKERは最大2枚までです');
      return;
    }

    // タイトル入力
    const newTitle = prompt('デッキ名を入力してください');
    if (!newTitle || !newTitle.trim()) {
      setImportError('デッキ名が必要です');
      return;
    }
    // タイトル重複チェック
    if (decks.some(d => d.title === newTitle.trim())) {
      setImportError('同じ名前のデッキが既に存在します');
      return;
    }

    // 保存
    try {
      await saveDeck({ mode: 'new', title: newTitle.trim() }, obj.cards, importJokers);
      setImportSuccess('デッキを作成しました');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'デッキの保存に失敗しました';
      setImportError(message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <fieldset
        disabled={isSaving}
        className="bg-gray-800 p-6 rounded-lg max-w-md w-full max-h-[95dvh] overflow-y-auto"
      >
        <h2 className="text-xl font-bold mb-4 text-white">デッキを保存</h2>

        <div className="mb-6">
          <div className="flex gap-4 mb-4">
            <button
              className={`px-3 py-1 rounded ${saveMode === 'new' ? 'bg-blue-500 text-white' : 'bg-gray-600'}`}
              onClick={() => {
                setSaveMode('new');
                setSaveError('');
              }}
            >
              新規作成
            </button>
            <button
              className={`px-3 py-1 rounded ${saveMode === 'overwrite' ? 'bg-blue-500 text-white' : 'bg-gray-600'}`}
              onClick={() => {
                setSaveMode('overwrite');
                setSaveError('');
              }}
              disabled={decks.length === 0}
            >
              上書き
            </button>
          </div>

          {saveMode === 'new' ? (
            <div>
              <label className="block text-white mb-2">デッキ名</label>
              <input
                type="text"
                className="w-full p-2 border rounded bg-gray-700 text-white"
                value={title}
                onChange={e => {
                  setTitle(e.target.value);
                  setSaveError('');
                }}
                placeholder="デッキ名を入力"
                autoFocus
              />
              <div className="mt-4">
                <label className="flex items-center text-white cursor-pointer">
                  <input
                    type="checkbox"
                    className="mr-2 h-4 w-4"
                    checked={isMainDeck}
                    onChange={e => setIsMainDeck(e.target.checked)}
                  />
                  メインのデッキにする
                </label>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-white mb-2">上書きするデッキを選択</label>
              <div className="max-h-60 overflow-y-auto bg-gray-700 rounded">
                {decks.map(deckItem => (
                  <button
                    type="button"
                    key={deckItem.id}
                    aria-pressed={selectedDeckId === deckItem.id}
                    className={`block w-full text-left p-2 cursor-pointer hover:bg-gray-600 ${
                      selectedDeckId === deckItem.id ? 'bg-blue-500' : ''
                    }`}
                    onClick={() => {
                      setSelectedDeckId(deckItem.id);
                      setSaveError('');
                    }}
                  >
                    <span className="text-white">{deckItem.title}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <label className="flex items-center text-white cursor-pointer">
                  <input
                    type="checkbox"
                    className="mr-2 h-4 w-4"
                    checked={isMainDeck}
                    onChange={e => setIsMainDeck(e.target.checked)}
                  />
                  メインのデッキにする
                </label>
              </div>
            </div>
          )}
        </div>

        {(duplicateTitle || saveError) && (
          <p role="alert" className="text-red-300">
            {duplicateTitle ? DUPLICATE_DECK_TITLE : saveError}
          </p>
        )}
        {/* --- デッキ内容コピー/インポート機能 --- */}
        <div className="mt-6 border-t border-gray-600 pt-4">
          {/* コピー */}
          <div className="mb-4">
            <button
              className="px-3 py-1 bg-green-600 text-white rounded"
              onClick={async () => {
                try {
                  const json = JSON.stringify({ cards: deck, jokers });
                  await navigator.clipboard.writeText(json);
                  setCopyFeedback('デッキ内容をコピーしました');
                  setTimeout(() => setCopyFeedback(''), 2000);
                } catch {
                  setCopyFeedback('コピーに失敗しました');
                  setTimeout(() => setCopyFeedback(''), 2000);
                }
              }}
            >
              デッキ内容をコピー
            </button>
            {copyFeedback && <span className="ml-3 text-sm text-green-300">{copyFeedback}</span>}
          </div>
          {/* インポート */}
          <div>
            <button
              className="px-3 py-1 bg-purple-600 text-white rounded"
              onClick={() => {
                setShowImport(v => !v);
                setImportText('');
                setImportError('');
                setImportSuccess('');
              }}
            >
              デッキ内容から作成
            </button>
          </div>
          {showImport && (
            <div className="mt-4 bg-gray-700 p-3 rounded">
              <label className="block text-white mb-2">デッキJSONを貼り付け</label>
              <textarea
                className="w-full p-2 rounded bg-gray-800 text-white mb-2"
                rows={4}
                value={importText}
                onChange={e => {
                  setImportText(e.target.value);
                  setImportError('');
                  setImportSuccess('');
                }}
                placeholder='{"cards": [...]}'
              />
              <button className="px-3 py-1 bg-blue-500 text-white rounded" onClick={handleImport}>
                デッキ作成
              </button>
              {importError && <div className="text-red-400 mt-2">{importError}</div>}
              {importSuccess && <div className="text-green-300 mt-2">{importSuccess}</div>}
            </div>
          )}
        </div>
        {/* --- 既存の保存/キャンセルボタン --- */}
        {deck.length !== 40 && (
          <p className="mt-6 text-sm text-yellow-300">
            編集中のデッキを保存するには40枚必要です（現在{deck.length}枚）
          </p>
        )}
        <div className="flex justify-end gap-2 mt-6">
          <button className="px-4 py-2 bg-gray-600 text-white rounded" onClick={handleClose}>
            キャンセル
          </button>
          <button
            className="px-4 py-2 bg-blue-500 text-white rounded disabled:bg-blue-800 disabled:cursor-not-allowed"
            onClick={handleSave}
            disabled={
              (saveMode === 'new' && (!title.trim() || duplicateTitle)) ||
              (saveMode === 'overwrite' && !selectedDeckId) ||
              deck.length !== 40
            }
          >
            {isSaving ? '保存中…' : '保存'}
          </button>
        </div>
      </fieldset>
    </div>
  );
};
