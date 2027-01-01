import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test';
import * as supabase from '../src/lib/supabase/client';
import { DeckService } from '../src/service/deck-service';
import { LocalStorageHelper } from '../src/service/local-storage';
import { DUPLICATE_DECK_TITLE } from '../src/type/deck';

const originalWindow = globalThis.window;
beforeEach(() => {
  const storage = new Map();
  globalThis.window = {
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  };
});

afterEach(() => {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
  mock.restore();
});

test('同名の新規保存はカード、JOKER、メインの指定を変更しない', async () => {
  const target = { mode: 'new', title: '紫' };
  const deck = await DeckService.saveDeck(null, target, ['A'], ['J'], true);
  await expect(DeckService.saveDeck(null, { mode: 'new', title: ' 紫 ' }, ['B'])).rejects.toThrow(
    DUPLICATE_DECK_TITLE
  );
  expect(LocalStorageHelper.getAllDecks()).toEqual([deck]);
  expect(LocalStorageHelper.getMainDeck()).toEqual(deck);
});

test('上書きは選択したIDだけを更新し、削除済みなら新規作成しない', async () => {
  const a = await DeckService.saveDeck(null, { mode: 'new', title: 'A' }, ['1']);
  const b = await DeckService.saveDeck(null, { mode: 'new', title: 'B' }, ['2']);
  const overwrite = { mode: 'overwrite', id: b.id };
  await DeckService.saveDeck(null, overwrite, ['3'], ['J']);
  expect(LocalStorageHelper.getAllDecks()).toEqual([a, { ...b, cards: ['3'], jokers: ['J'] }]);
  LocalStorageHelper.deleteDeck('B');
  const replacement = await DeckService.saveDeck(null, { mode: 'new', title: 'B' }, ['4']);
  await expect(DeckService.saveDeck(null, overwrite, ['5'])).rejects.toThrow('見つかりません');
  expect(LocalStorageHelper.getAllDecks()).toEqual([a, replacement]);
});

test('Supabaseの新規保存で重複エラーになっても更新しない', async () => {
  const query = {
    insert: mock(() => query),
    update: mock(() => query),
    select: () => query,
    single: async () => ({ error: { code: '23505' } }),
  };
  spyOn(supabase, 'createClient').mockReturnValue({ from: () => query });
  await expect(DeckService.saveDeck('user', { mode: 'new', title: ' 紫 ' }, ['A'])).rejects.toThrow(
    DUPLICATE_DECK_TITLE
  );
  expect(query.insert).toHaveBeenCalledWith({
    user_id: 'user',
    title: '紫',
    cards: ['A'],
    jokers: [],
    is_main: false,
  });
  expect(query.update).not.toHaveBeenCalled();
});

test('Supabaseの上書きはオーナーとデッキIDを指定する', async () => {
  const query = {
    update: () => query,
    eq: mock(() => query),
    select: () => query,
    single: async () => ({ data: { id: 'deck', user_id: 'user', title: '紫', cards: ['A'] } }),
  };
  spyOn(supabase, 'createClient').mockReturnValue({ from: () => query });
  await DeckService.saveDeck('user', { mode: 'overwrite', id: 'deck' }, ['A']);
  expect(query.eq).toHaveBeenCalledWith('user_id', 'user');
  expect(query.eq).toHaveBeenCalledWith('id', 'deck');
});
