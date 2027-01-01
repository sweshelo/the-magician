import { nanoid } from 'nanoid';
import { DUPLICATE_DECK_TITLE, type DeckData, type DeckSaveTarget } from '@/type/deck';

// Re-export DeckData from centralized type definition
export type { DeckData } from '@/type/deck';

export const LocalStorageHelper = {
  playerName: (): string => {
    // Check if code is running in a browser environment
    if (typeof window === 'undefined') {
      return '';
    }

    const id = window.localStorage.getItem('playerName');
    if (id !== null) {
      return id;
    } else {
      return 'エージェント候補生';
    }
  },

  setPlayerName: (name: string) => {
    window.localStorage.setItem('playerName', name);
  },

  playerId: (): string => {
    // Check if code is running in a browser environment
    if (typeof window === 'undefined') {
      return '';
    }

    const id = window.localStorage.getItem('playerId');
    if (id !== null) {
      return id;
    } else {
      // Generate UUID safely
      const newId = nanoid();
      window.localStorage.setItem('playerId', newId);
      return newId;
    }
  },

  // Get all saved decks
  getAllDecks: (): DeckData[] => {
    if (typeof window === 'undefined') {
      return [];
    }

    const decksStr = window.localStorage.getItem('decks');
    if (decksStr) {
      try {
        return JSON.parse(decksStr);
      } catch (e) {
        console.error('Error parsing decks from localStorage', e);
        return [];
      }
    }
    return [];
  },

  // Save a deck (new or overwrite)
  saveDeck: (
    target: DeckSaveTarget,
    cards: string[],
    jokers: string[] = [],
    isMainDeck: boolean = false
  ): DeckData => {
    const decks = LocalStorageHelper.getAllDecks();
    let saved: DeckData;
    if (target.mode === 'overwrite') {
      const index = decks.findIndex(deck => deck.id === target.id);
      if (index < 0) throw new Error('上書きするデッキが見つかりません。');
      saved = { ...decks[index], cards, jokers };
      decks[index] = saved;
    } else {
      const title = target.title.trim();
      if (!title) throw new Error('デッキ名を入力してください。');
      if (decks.some(deck => deck.title.trim() === title)) throw new Error(DUPLICATE_DECK_TITLE);
      saved = { id: nanoid(), title, cards, jokers };
      decks.push(saved);
    }

    window.localStorage.setItem('decks', JSON.stringify(decks));
    if (isMainDeck) LocalStorageHelper.setMainDeckId(saved.id);
    return saved;
  },

  // Get a deck by ID
  getDeckById: (id: string): DeckData | null => {
    if (typeof window === 'undefined') {
      return null;
    }

    const decks = LocalStorageHelper.getAllDecks();
    const deck = decks.find(d => d.id === id);
    return deck || null;
  },

  // Delete a deck
  deleteDeck: (title: string): void => {
    if (typeof window === 'undefined') {
      return;
    }

    const decks = LocalStorageHelper.getAllDecks();
    const deckToDelete = decks.find(deck => deck.title === title);
    const filteredDecks = decks.filter(deck => deck.title !== title);
    window.localStorage.setItem('decks', JSON.stringify(filteredDecks));

    // If the deleted deck was the main deck, clear the main deck reference
    if (deckToDelete && LocalStorageHelper.getMainDeckId() === deckToDelete.id) {
      window.localStorage.removeItem('deck');
    }
  },

  // Get the main deck ID
  getMainDeckId: (): string | null => {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.localStorage.getItem('deck');
  },

  // Set the main deck ID
  setMainDeckId: (id: string): void => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem('deck', id);
  },

  // Get the main deck
  getMainDeck: (): DeckData | null => {
    if (typeof window === 'undefined') {
      return null;
    }

    const mainDeckId = LocalStorageHelper.getMainDeckId();
    if (!mainDeckId) return null;

    return LocalStorageHelper.getDeckById(mainDeckId);
  },
};
