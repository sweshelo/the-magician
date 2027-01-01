import { createClient } from '@/lib/supabase/client';
import { LocalStorageHelper } from './local-storage';
import {
  DUPLICATE_DECK_TITLE,
  normalizeDeckData,
  type DeckData,
  type DeckSaveTarget,
} from '@/type/deck';
import type { Deck } from '@/type/supabase';

/**
 * Deck（Supabase用）からDeckData（フロントエンド用）への変換
 */
const fromSupabaseDeck = (deck: Deck): DeckData => ({
  id: deck.id,
  title: deck.title,
  cards: deck.cards,
  jokers: deck.jokers,
  is_public: deck.is_public,
  user_id: deck.user_id,
});

/**
 * デッキサービス
 * ログイン状態に応じてSupabaseまたはLocalStorageを使い分ける
 */
export const DeckService = {
  /**
   * 全デッキを取得
   */
  async getAllDecks(userId: string | null): Promise<DeckData[]> {
    // ゲストモード
    if (!userId) {
      return LocalStorageHelper.getAllDecks();
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from('decks')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('デッキ取得エラー:', error);
      throw error;
    }

    return (data ?? []).map(fromSupabaseDeck);
  },

  /**
   * メインデッキを取得
   */
  async getMainDeck(userId: string | null): Promise<DeckData | null> {
    // ゲストモード
    if (!userId) {
      return LocalStorageHelper.getMainDeck();
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from('decks')
      .select('*')
      .eq('user_id', userId)
      .eq('is_main', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // メインデッキが設定されていない
        return null;
      }
      console.error('メインデッキ取得エラー:', error);
      throw error;
    }

    return data ? fromSupabaseDeck(data) : null;
  },

  /**
   * デッキを保存（新規または上書き）
   */
  async saveDeck(
    userId: string | null,
    target: DeckSaveTarget,
    cards: string[],
    jokers: string[] = [],
    isMain: boolean = false
  ): Promise<DeckData> {
    // ゲストモード
    if (!userId) {
      return LocalStorageHelper.saveDeck(target, cards, jokers, isMain);
    }

    const supabase = createClient();

    if (target.mode === 'overwrite') {
      const { data, error } = await supabase
        .from('decks')
        .update({ cards, jokers, is_main: isMain })
        .eq('user_id', userId)
        .eq('id', target.id)
        .select()
        .single();

      if (error) throw error;
      return fromSupabaseDeck(data);
    }

    // 同時保存でも既存データを更新しないよう、重複判定は (user_id, title) の一意制約に任せる。
    const title = target.title.trim();
    if (!title) throw new Error('デッキ名を入力してください。');
    const { data, error } = await supabase
      .from('decks')
      .insert({ user_id: userId, title, cards, jokers, is_main: isMain })
      .select()
      .single();
    if (error?.code === '23505') throw new Error(DUPLICATE_DECK_TITLE);
    if (error) throw error;
    return fromSupabaseDeck(data);
  },

  /**
   * デッキを削除
   */
  async deleteDeck(userId: string | null, deckId: string): Promise<void> {
    // ゲストモード
    if (!userId) {
      const deck = LocalStorageHelper.getDeckById(deckId);
      if (deck) {
        LocalStorageHelper.deleteDeck(deck.title);
      }
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.from('decks').delete().eq('id', deckId).eq('user_id', userId);

    if (error) {
      console.error('デッキ削除エラー:', error);
      throw error;
    }
  },

  /**
   * メインデッキを設定
   */
  async setMainDeck(userId: string | null, deckId: string): Promise<void> {
    // ゲストモード
    if (!userId) {
      LocalStorageHelper.setMainDeckId(deckId);
      return;
    }

    const supabase = createClient();

    // トリガーで他のデッキのis_mainはfalseに自動更新される
    const { error } = await supabase
      .from('decks')
      .update({ is_main: true })
      .eq('id', deckId)
      .eq('user_id', userId);

    if (error) {
      console.error('メインデッキ設定エラー:', error);
      throw error;
    }
  },

  /**
   * LocalStorageからSupabaseへデッキを移行
   */
  async migrateFromLocalStorage(userId: string): Promise<{ success: number; failed: number }> {
    const localDecks = LocalStorageHelper.getAllDecks();
    const mainDeckId = LocalStorageHelper.getMainDeckId();

    let success = 0;
    let failed = 0;

    for (const deck of localDecks) {
      try {
        const normalized = normalizeDeckData(deck);
        const isMain = deck.id === mainDeckId;

        await this.saveDeck(
          userId,
          { mode: 'new', title: normalized.title },
          normalized.cards,
          normalized.jokers,
          isMain
        );

        success++;
      } catch (error) {
        console.error(`デッキ "${deck.title}" の移行に失敗:`, error);
        failed++;
      }
    }

    return { success, failed };
  },

  /**
   * LocalStorageのデッキをクリア
   */
  clearLocalStorage(): void {
    const decks = LocalStorageHelper.getAllDecks();
    for (const deck of decks) {
      LocalStorageHelper.deleteDeck(deck.title);
    }
  },
};
