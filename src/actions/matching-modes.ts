'use server';

import { createClient } from '@/lib/supabase/server';
import { checkAdminAccess } from './admin';
import { DEFAULT_ROOM_SETTINGS } from '@/constants/room';
import type { Rule } from '@/submodule/suit/types';
import type { MatchingModeDefinition } from '@/submodule/suit/types';
import {
  isRecord,
  isValidMatchingModeId,
  looksLikeRule,
  normalizeRule,
  parseCardRestriction,
  parseDeckRestrictions,
  parseMatchingModeRow,
  parseRuleModifiers,
  parseTags,
} from '@/submodule/suit/matching';

// ===== 型定義 =====

/** 管理画面で扱うモード（削除済みを含む） */
export type AdminMatchingMode = {
  id: string;
  /** 定義を解析できたときの内容 */
  definition: MatchingModeDefinition | null;
  /** 定義が壊れているときの理由（the-fool はこのモードを使わない） */
  parseError: string | null;
  displayName: string;
  enabled: boolean;
  sortOrder: number;
  deletedAt: string | null;
  updatedAt: string;
};

/** モードの作成・更新で送る内容（MatchingModeDefinition から id を除いたもの） */
export type MatchingModeInput = Omit<MatchingModeDefinition, 'id'>;

export type MatchingModeMutationResult = { success: true } | { success: false; message: string };

// ===== ヘルパー =====

const DEFAULT_RULE: Rule = DEFAULT_ROOM_SETTINGS.rule;

function isSupabaseDisabled(): boolean {
  return process.env.DISABLE_SUPABASE === 'true';
}

function toAdminMode(row: unknown): AdminMatchingMode | null {
  if (!isRecord(row) || typeof row.id !== 'string') return null;
  const parsed = parseMatchingModeRow(row, DEFAULT_RULE);
  return {
    id: row.id,
    definition: parsed.ok ? parsed.value : null,
    parseError: parsed.ok ? null : parsed.error,
    displayName: typeof row.display_name === 'string' ? row.display_name : row.id,
    enabled: row.enabled === true,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
    deletedAt: typeof row.deleted_at === 'string' ? row.deleted_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : '',
  };
}

/**
 * 入力を検証し、matching_modes テーブルに書き込む形にする
 */
function toRowValues(input: unknown):
  | {
      ok: true;
      values: {
        display_name: string;
        description: string;
        tags: MatchingModeDefinition['tags'];
        sort_order: number;
        enabled: boolean;
        consumes_credit: boolean;
        rule: Rule;
        card_restriction: MatchingModeDefinition['cardRestriction'];
        deck_restrictions: MatchingModeDefinition['deckRestrictions'];
        rule_modifiers: MatchingModeDefinition['ruleModifiers'];
      };
    }
  | { ok: false; message: string } {
  if (!isRecord(input)) return { ok: false, message: '入力が不正です' };

  const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : '';
  if (displayName.length < 1 || displayName.length > 64) {
    return { ok: false, message: '表示名は1〜64文字で入力してください' };
  }
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (description.length > 500) {
    return { ok: false, message: '説明は500文字以内で入力してください' };
  }
  const sortOrder = input.sortOrder;
  if (typeof sortOrder !== 'number' || !Number.isInteger(sortOrder)) {
    return { ok: false, message: '並び順は整数で入力してください' };
  }
  if (typeof input.enabled !== 'boolean' || typeof input.consumesCredit !== 'boolean') {
    return { ok: false, message: '入力が不正です' };
  }
  if (!looksLikeRule(input.rule)) return { ok: false, message: 'ルールが不正です' };

  const tags = parseTags(input.tags);
  if (!tags.ok) return { ok: false, message: tags.error };
  const cardRestriction = parseCardRestriction(input.cardRestriction);
  if (!cardRestriction.ok) return { ok: false, message: cardRestriction.error };
  const deckRestrictions = parseDeckRestrictions(input.deckRestrictions);
  if (!deckRestrictions.ok) return { ok: false, message: deckRestrictions.error };
  const ruleModifiers = parseRuleModifiers(input.ruleModifiers);
  if (!ruleModifiers.ok) return { ok: false, message: ruleModifiers.error };

  return {
    ok: true,
    values: {
      display_name: displayName,
      description,
      tags: tags.value,
      sort_order: sortOrder,
      enabled: input.enabled,
      consumes_credit: input.consumesCredit,
      rule: normalizeRule(input.rule, DEFAULT_RULE),
      card_restriction: cardRestriction.value,
      deck_restrictions: deckRestrictions.value,
      rule_modifiers: ruleModifiers.value,
    },
  };
}

// ===== Server Actions =====

/**
 * モード一覧を取得（管理画面用。削除済みを含む）
 */
export async function getAdminMatchingModes(): Promise<AdminMatchingMode[]> {
  if (isSupabaseDisabled()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('matching_modes')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) {
    console.error('モード一覧取得エラー:', error);
    return [];
  }

  return (data ?? []).flatMap(row => toAdminMode(row) ?? []);
}

/**
 * モードを1件取得（管理画面用）
 */
export async function getAdminMatchingMode(id: string): Promise<AdminMatchingMode | null> {
  if (isSupabaseDisabled()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.from('matching_modes').select('*').eq('id', id).single();

  if (error) {
    console.error('モード取得エラー:', error);
    return null;
  }
  return toAdminMode(data);
}

/**
 * モード ID と表示名の対応（対戦履歴の表示用。削除済みを含む）
 */
export async function getMatchingModeNames(): Promise<Record<string, string>> {
  if (isSupabaseDisabled()) return {};

  const supabase = await createClient();
  const { data, error } = await supabase.from('matching_modes').select('id, display_name');
  if (error) {
    console.error('モード名取得エラー:', error);
    return {};
  }
  return Object.fromEntries((data ?? []).map(row => [row.id, row.display_name]));
}

/**
 * モードを作成
 */
export async function createMatchingMode(
  id: string,
  input: MatchingModeInput
): Promise<MatchingModeMutationResult> {
  if (isSupabaseDisabled()) return { success: false, message: '開発モードでは編集できません' };

  const adminCheck = await checkAdminAccess();
  if ('error' in adminCheck) return { success: false, message: adminCheck.error };

  if (!isValidMatchingModeId(id)) {
    return {
      success: false,
      message: 'ID は英小文字で始まり、英小文字・数字・-・_ のみの32文字以内で入力してください',
    };
  }
  const validated = toRowValues(input);
  if (!validated.ok) return { success: false, message: validated.message };

  const supabase = await createClient();
  const { error } = await supabase.from('matching_modes').insert({ id, ...validated.values });

  if (error) {
    console.error('モード作成エラー:', error);
    if (error.code === '23505') {
      return {
        success: false,
        message: 'この ID は既に使われています（削除済みのモードも含む）',
      };
    }
    return { success: false, message: 'モードの作成に失敗しました' };
  }
  return { success: true };
}

/**
 * モードを更新
 */
export async function updateMatchingMode(
  id: string,
  input: MatchingModeInput
): Promise<MatchingModeMutationResult> {
  if (isSupabaseDisabled()) return { success: false, message: '開発モードでは編集できません' };

  const adminCheck = await checkAdminAccess();
  if ('error' in adminCheck) return { success: false, message: adminCheck.error };

  const validated = toRowValues(input);
  if (!validated.ok) return { success: false, message: validated.message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('matching_modes')
    .update(validated.values)
    .eq('id', id)
    .select('id');

  if (error || !data || data.length === 0) {
    console.error('モード更新エラー:', error);
    return { success: false, message: 'モードの更新に失敗しました' };
  }
  return { success: true };
}

/**
 * モードの受付を開始・停止
 */
export async function setMatchingModeEnabled(
  id: string,
  enabled: boolean
): Promise<MatchingModeMutationResult> {
  return patchMatchingMode(id, { enabled }, '受付状態の変更に失敗しました');
}

/**
 * モードを削除（論理削除。過去の対戦ログが ID を参照しているため行は残す）
 */
export async function deleteMatchingMode(id: string): Promise<MatchingModeMutationResult> {
  return patchMatchingMode(id, { deleted_at: new Date().toISOString() }, '削除に失敗しました');
}

/**
 * 削除したモードを元に戻す（受付は停止した状態で戻す）
 */
export async function restoreMatchingMode(id: string): Promise<MatchingModeMutationResult> {
  return patchMatchingMode(id, { deleted_at: null, enabled: false }, '復元に失敗しました');
}

async function patchMatchingMode(
  id: string,
  values: { enabled?: boolean; deleted_at?: string | null },
  failureMessage: string
): Promise<MatchingModeMutationResult> {
  if (isSupabaseDisabled()) return { success: false, message: '開発モードでは編集できません' };

  const adminCheck = await checkAdminAccess();
  if ('error' in adminCheck) return { success: false, message: adminCheck.error };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('matching_modes')
    .update(values)
    .eq('id', id)
    .select('id');

  if (error || !data || data.length === 0) {
    console.error('モード更新エラー:', error);
    return { success: false, message: failureMessage };
  }
  return { success: true };
}
