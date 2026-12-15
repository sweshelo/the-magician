'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import Link from 'next/link';
import {
  createMatchingMode,
  updateMatchingMode,
  type MatchingModeInput,
} from '@/actions/matching-modes';
import type {
  CardRestriction,
  MatchingModeTag,
  MatchingModeTagColor,
  Rule,
  RuleModifierConfig,
  RuleModifierDefinition,
  RuleModifierParamValue,
} from '@/submodule/suit/types';
import {
  DEFAULT_DEBUG_RULE,
  MATCHING_MODE_TAG_COLORS,
  RULE_MODIFIER_DEFINITIONS,
  isValidMatchingModeId,
  parseCardRestriction,
} from '@/submodule/suit/matching';
import master from '@/submodule/suit/catalog/catalog';
import { HandicapSettings } from '@/feature/RoomCreator/components/HandicapSettings';
import { MaxSettings } from '@/feature/RoomCreator/components/MaxSettings';
import { DrawSettings } from '@/feature/RoomCreator/components/DrawSettings';
import { CpSettings } from '@/feature/RoomCreator/components/CpSettings';
import { JokerSettings } from '@/feature/RoomCreator/components/JokerSettings';
import { PlayerSettings } from '@/feature/RoomCreator/components/PlayerSettings';
import { MiscSettings } from '@/feature/RoomCreator/components/MiscSettings';
import { DebugSettings } from '@/feature/RoomCreator/components/DebugSettings';
import type { ExtendedRule, RoomCreatorFormParams } from '@/feature/RoomCreator/type';
import { MODE_TAG_CLASSES } from '@/feature/Matching/modeTag';

type CardRestrictionMode = 'none' | 'range' | 'json';

const CARD_MODE_OPTIONS: { value: CardRestrictionMode; label: string }[] = [
  { value: 'none', label: '制限なし' },
  { value: 'range', label: 'バージョン範囲' },
  { value: 'json', label: 'JSON で指定' },
];

/** カード制限を、フォームで扱いやすい「バージョン範囲」の形に分解できるか調べる */
function toVersionRange(restriction: CardRestriction | null): { min: string; max: string } | null {
  if (restriction === null) return { min: '', max: '' };
  if (restriction.type === 'version') {
    if (restriction.operator === '>=') return { min: String(restriction.value), max: '' };
    if (restriction.operator === '<=') return { min: '', max: String(restriction.value) };
    return null;
  }
  if (restriction.type === 'and' && restriction.conditions.length === 2) {
    const [a, b] = restriction.conditions;
    if (
      a?.type === 'version' &&
      a.operator === '>=' &&
      b?.type === 'version' &&
      b.operator === '<='
    ) {
      return { min: String(a.value), max: String(b.value) };
    }
  }
  return null;
}

function fromVersionRange(min: string, max: string): CardRestriction | null {
  const conditions: CardRestriction[] = [];
  if (min.trim() !== '') conditions.push({ type: 'version', operator: '>=', value: Number(min) });
  if (max.trim() !== '') conditions.push({ type: 'version', operator: '<=', value: Number(max) });
  if (conditions.length === 0) return null;
  if (conditions.length === 1) return conditions[0] ?? null;
  return { type: 'and', conditions };
}

function toExtendedRule(rule: Rule): ExtendedRule {
  return { ...rule, debug: rule.debug ?? DEFAULT_DEBUG_RULE };
}

function defaultParams(definition: RuleModifierDefinition): Record<string, RuleModifierParamValue> {
  return Object.fromEntries(
    Object.entries(definition.params).map(([key, schema]) => [key, schema.default])
  );
}

/** 幅を指定しない入力欄 */
const fieldClass = 'px-3 py-2 bg-gray-700 text-white rounded-md';
const inputClass = `w-full ${fieldClass}`;
const labelClass = 'block text-gray-400 text-sm mb-1';

interface Props {
  /** 編集時はモード ID。新規作成時は undefined */
  modeId?: string;
  initial: MatchingModeInput;
}

export function MatchingModeForm({ modeId, initial }: Props) {
  const router = useRouter();
  const isNew = modeId === undefined;

  const [id, setId] = useState('');
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [description, setDescription] = useState(initial.description);
  const [sortOrder, setSortOrder] = useState(initial.sortOrder);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [consumesCredit, setConsumesCredit] = useState(initial.consumesCredit);
  const [tags, setTags] = useState<MatchingModeTag[]>(initial.tags);

  // カード制限
  const initialRange = toVersionRange(initial.cardRestriction);
  const [cardMode, setCardMode] = useState<CardRestrictionMode>(
    initial.cardRestriction === null ? 'none' : initialRange ? 'range' : 'json'
  );
  const [minVersion, setMinVersion] = useState(initialRange?.min ?? '');
  const [maxVersion, setMaxVersion] = useState(initialRange?.max ?? '');
  const [cardJson, setCardJson] = useState(
    initial.cardRestriction ? JSON.stringify(initial.cardRestriction, null, 2) : ''
  );

  // デッキ制限（同名カードの枚数）
  const initialSameName = initial.deckRestrictions.find(r => r.type === 'sameNameLimit');
  const [sameNameEnabled, setSameNameEnabled] = useState(initialSameName !== undefined);
  const [sameNameMax, setSameNameMax] = useState(initialSameName?.max ?? 3);

  // 特殊ルール
  const [modifiers, setModifiers] = useState<RuleModifierConfig[]>(initial.ruleModifiers);

  // ルール（ルーム作成画面の部品を流用）
  const initialRule = useMemo(() => toExtendedRule(initial.rule), [initial.rule]);
  const { register, getValues, control } = useForm<RoomCreatorFormParams>({
    defaultValues: { name: '', rule: initialRule },
  });
  const debugEnable = useWatch({ control, name: 'rule.debug.enable' });
  const debugActions = useWatch({ control, name: 'rule.debug.actions' });

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const versionRange = useMemo(() => {
    const versions = Array.from(master.values()).map(card => card.info.version);
    return { min: Math.min(...versions), max: Math.max(...versions) };
  }, []);

  const buildCardRestriction = ():
    { ok: true; value: CardRestriction | null } | { ok: false; error: string } => {
    switch (cardMode) {
      case 'none':
        return { ok: true, value: null };
      case 'range':
        return { ok: true, value: fromVersionRange(minVersion, maxVersion) };
      case 'json': {
        let parsed: unknown;
        try {
          parsed = JSON.parse(cardJson);
        } catch {
          return { ok: false, error: 'カード制限の JSON を読み取れません' };
        }
        const result = parseCardRestriction(parsed);
        return result.ok ? result : { ok: false, error: `カード制限: ${result.error}` };
      }
    }
  };

  const handleSubmit = async () => {
    setError(null);

    if (isNew && !isValidMatchingModeId(id)) {
      setError('ID は英小文字で始まり、英小文字・数字・-・_ のみの32文字以内で入力してください');
      return;
    }
    const cardRestriction = buildCardRestriction();
    if (!cardRestriction.ok) {
      setError(cardRestriction.error);
      return;
    }

    const input: MatchingModeInput = {
      displayName,
      description,
      tags,
      sortOrder,
      enabled,
      consumesCredit,
      rule: getValues('rule'),
      cardRestriction: cardRestriction.value,
      deckRestrictions: sameNameEnabled ? [{ type: 'sameNameLimit', max: sameNameMax }] : [],
      ruleModifiers: modifiers,
    };

    setIsSaving(true);
    const result = isNew
      ? await createMatchingMode(id, input)
      : await updateMatchingMode(modeId, input);
    setIsSaving(false);

    if (!result.success) {
      setError(result.message);
      return;
    }
    router.push('/admin/modes');
    router.refresh();
  };

  const toggleModifier = (definition: RuleModifierDefinition, checked: boolean) => {
    setModifiers(prev =>
      checked
        ? [...prev, { id: definition.id, params: defaultParams(definition) }]
        : prev.filter(m => m.id !== definition.id)
    );
  };

  const setModifierParam = (modifierId: string, key: string, value: RuleModifierParamValue) => {
    setModifiers(prev =>
      prev.map(m => (m.id === modifierId ? { ...m, params: { ...m.params, [key]: value } } : m))
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">
          {isNew ? 'モードを追加' : `モードを編集: ${modeId}`}
        </h2>
        <Link href="/admin/modes" className="text-sm text-gray-400 hover:text-white">
          一覧へ戻る
        </Link>
      </div>

      {/* 基本情報 */}
      <section className="bg-gray-800 p-6 rounded-lg space-y-4">
        <h3 className="text-white font-semibold">基本情報</h3>
        {isNew ? (
          <div>
            <label className={labelClass}>
              ID（作成後は変更できません。英小文字で始まる英小文字・数字・-・_、32文字以内）
            </label>
            <input
              value={id}
              onChange={e => setId(e.target.value)}
              placeholder="例: standard-v2"
              className={inputClass}
            />
          </div>
        ) : null}
        <div>
          <label className={labelClass}>表示名</label>
          <input
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            maxLength={64}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>説明（モード選択画面に表示）</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            maxLength={500}
            rows={2}
            className={inputClass}
          />
        </div>
        <div className="flex flex-wrap gap-6">
          <div>
            <label className={labelClass}>並び順（小さいほど上）</label>
            <input
              type="number"
              value={sortOrder}
              onChange={e => setSortOrder(Math.trunc(Number(e.target.value)))}
              className={`${fieldClass} w-32`}
            />
          </div>
          <label className="flex items-center gap-2 text-white">
            <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
            マッチングを受け付ける
          </label>
          <label className="flex items-center gap-2 text-white">
            <input
              type="checkbox"
              checked={consumesCredit}
              onChange={e => setConsumesCredit(e.target.checked)}
            />
            プレイ回数を消費する
          </label>
        </div>

        {/* バッジ */}
        <div>
          <label className={labelClass}>バッジ（モード選択画面に表示）</label>
          <div className="space-y-2">
            {tags.map((tag, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  value={tag.text}
                  onChange={e =>
                    setTags(prev =>
                      prev.map((t, i) => (i === index ? { ...t, text: e.target.value } : t))
                    )
                  }
                  className={`${fieldClass} w-40`}
                />
                <select
                  value={tag.color}
                  onChange={e => {
                    const color = MATCHING_MODE_TAG_COLORS.find(c => c === e.target.value);
                    if (!color) return;
                    setTags(prev => prev.map((t, i) => (i === index ? { ...t, color } : t)));
                  }}
                  className="px-2 py-2 bg-gray-700 text-white rounded-md"
                >
                  {MATCHING_MODE_TAG_COLORS.map((color: MatchingModeTagColor) => (
                    <option key={color} value={color}>
                      {color}
                    </option>
                  ))}
                </select>
                <span
                  className={`px-1 rounded-sm text-xs border-2 bg-white ${MODE_TAG_CLASSES[tag.color]}`}
                >
                  {tag.text || 'プレビュー'}
                </span>
                <button
                  type="button"
                  onClick={() => setTags(prev => prev.filter((_, i) => i !== index))}
                  className="text-sm text-red-400 hover:text-red-300"
                >
                  削除
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTags(prev => [...prev, { text: '', color: 'blue' }])}
              className="text-sm text-indigo-400 hover:text-indigo-300"
            >
              + バッジを追加
            </button>
          </div>
        </div>
      </section>

      {/* デッキレギュレーション */}
      <section className="bg-gray-800 p-6 rounded-lg space-y-4">
        <h3 className="text-white font-semibold">デッキレギュレーション</h3>
        <div>
          <label className={labelClass}>使用できるカード</label>
          <div className="flex gap-4 text-white text-sm mb-2">
            {CARD_MODE_OPTIONS.map(({ value, label }) => (
              <label key={value} className="flex items-center gap-1">
                <input
                  type="radio"
                  checked={cardMode === value}
                  onChange={() => setCardMode(value)}
                />
                {label}
              </label>
            ))}
          </div>
          {cardMode === 'range' && (
            <div className="flex items-center gap-2 text-white text-sm">
              <input
                type="number"
                value={minVersion}
                onChange={e => setMinVersion(e.target.value)}
                placeholder="下限なし"
                className={`${fieldClass} w-28`}
              />
              <span>≦ カードのバージョン ≦</span>
              <input
                type="number"
                value={maxVersion}
                onChange={e => setMaxVersion(e.target.value)}
                placeholder="上限なし"
                className={`${fieldClass} w-28`}
              />
              <span className="text-gray-400">
                （カタログ上のバージョン: {versionRange.min}〜{versionRange.max}）
              </span>
            </div>
          )}
          {cardMode === 'json' && (
            <div>
              <textarea
                value={cardJson}
                onChange={e => setCardJson(e.target.value)}
                rows={8}
                className={`${inputClass} font-mono text-xs`}
              />
              <p className="text-xs text-gray-400 mt-1">
                {
                  '形式: {"type":"version","operator":">=","value":6} / {"type":"and"|"or","conditions":[...]} / {"type":"not","condition":{...}}'
                }
              </p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-white">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={sameNameEnabled}
              onChange={e => setSameNameEnabled(e.target.checked)}
            />
            同名カードの枚数を制限する
          </label>
          {sameNameEnabled && (
            <>
              <input
                type="number"
                min={1}
                max={40}
                value={sameNameMax}
                onChange={e => setSameNameMax(Math.max(1, Math.trunc(Number(e.target.value))))}
                className={`${fieldClass} w-20`}
              />
              <span>枚まで</span>
            </>
          )}
        </div>
      </section>

      {/* 特殊ルール */}
      <section className="bg-gray-800 p-6 rounded-lg space-y-4">
        <h3 className="text-white font-semibold">特殊ルール</h3>
        {RULE_MODIFIER_DEFINITIONS.map(definition => {
          const config = modifiers.find(m => m.id === definition.id);
          return (
            <div key={definition.id} className="border border-gray-700 rounded-md p-3">
              <label className="flex items-center gap-2 text-white">
                <input
                  type="checkbox"
                  checked={config !== undefined}
                  onChange={e => toggleModifier(definition, e.target.checked)}
                />
                {definition.label}
              </label>
              <p className="text-xs text-gray-400 mt-1">{definition.description}</p>
              {config && (
                <div className="flex flex-wrap gap-4 mt-3">
                  {Object.entries(definition.params).map(([key, schema]) => {
                    const value = config.params[key] ?? schema.default;
                    return (
                      <div key={key}>
                        <label className={labelClass}>{schema.label}</label>
                        {schema.type === 'number' && (
                          <input
                            type="number"
                            min={schema.min}
                            max={schema.max}
                            step={schema.integer ? 1 : 'any'}
                            value={typeof value === 'number' ? value : schema.default}
                            onChange={e =>
                              setModifierParam(definition.id, key, Number(e.target.value))
                            }
                            className={`${fieldClass} w-24`}
                          />
                        )}
                        {schema.type === 'boolean' && (
                          <input
                            type="checkbox"
                            checked={value === true}
                            onChange={e => setModifierParam(definition.id, key, e.target.checked)}
                          />
                        )}
                        {schema.type === 'select' && (
                          <select
                            value={typeof value === 'string' ? value : schema.default}
                            onChange={e => setModifierParam(definition.id, key, e.target.value)}
                            className="px-2 py-2 bg-gray-700 text-white rounded-md"
                          >
                            {schema.options.map(option => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* ルール */}
      <section className="bg-gray-800 p-6 rounded-lg space-y-4">
        <h3 className="text-white font-semibold">ルール</h3>
        {debugEnable && (
          <div
            className={`p-3 rounded-md text-sm border ${
              debugActions === false
                ? 'bg-yellow-900 border-yellow-600 text-yellow-100'
                : 'bg-red-900 border-red-600 text-red-100'
            }`}
          >
            {debugActions === false
              ? 'デバッグモードが有効です（情報公開のみ）。公開設定は両プレイヤーに適用されます。'
              : 'デバッグ操作が許可されています。プレイヤーが任意のカードを引く・生成する・出すことができます。このモードの対戦は統計・ランキングから除外されます。'}
          </div>
        )}
        <div className="bg-white rounded-md p-4">
          <HandicapSettings register={register} defaults={initialRule} />
          <MaxSettings register={register} defaults={initialRule} />
          <DrawSettings register={register} defaults={initialRule} />
          <CpSettings register={register} defaults={initialRule} />
          <JokerSettings register={register} defaults={initialRule} />
          <PlayerSettings register={register} defaults={initialRule} />
          <MiscSettings register={register} defaults={initialRule} />
          <DebugSettings register={register} defaults={initialRule} />
        </div>
      </section>

      {error && (
        <div className="p-3 bg-red-900 border border-red-600 text-red-200 rounded-md">{error}</div>
      )}

      <div className="flex justify-end gap-2">
        <Link
          href="/admin/modes"
          className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 transition-colors"
        >
          キャンセル
        </Link>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSaving}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
        >
          {isSaving ? '保存中...' : isNew ? '作成' : '保存'}
        </button>
      </div>
    </div>
  );
}
