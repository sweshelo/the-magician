'use client';

import { CardDetailWindow } from '@/component/ui/CardDetailWindow';
import { CardView } from '@/component/ui/CardView';
import { defaultUIColors } from '@/helper/color';
import master from '@/submodule/suit/catalog/catalog';
import { ICard, Catalog } from '@/submodule/suit/types';
import {
  useCallback,
  useMemo,
  useState,
  memo,
  useRef,
  useLayoutEffect,
  useTransition,
} from 'react';
import { DeckSaveDialog } from './DeckDialogs';
import { DeckListModal } from '@/component/ui/DeckListModal';
import { useDeck } from '@/hooks/deck';
import { Button } from '@/component/interface/button';
import { DeckPreview } from './DeckPreview';
import { useRouter, useSearchParams } from 'next/navigation';
import { STARTER_DECK, STARTER_JOKERS } from '@/constants/deck';
import type { DeckSaveTarget } from '@/type/deck';
import { JokerSelectDialog } from './JokerSelectDialog';
import { VirtualCardList } from './VirtualCardList';
import { originality } from '@/helper/originality';

// Memoized Card Component for DeckView
const MemoizedCardView = memo(
  ({ card, onClick }: { card: ICard; onClick: () => void }) => {
    return <CardView card={card} isSmall onClick={onClick} />;
  },
  (prevProps, nextProps) => {
    return prevProps.card.catalogId === nextProps.card.catalogId;
  }
);

MemoizedCardView.displayName = 'MemoizedCardView';

// Helper function to get unique values from catalog
const getUniqueValues = <T,>(getter: (catalog: Catalog) => T | T[] | undefined): T[] => {
  const values = new Set<T>();

  master.forEach(catalog => {
    const value = getter(catalog);
    if (Array.isArray(value)) {
      value.forEach(v => v !== undefined && values.add(v));
    } else if (value !== undefined) {
      values.add(value);
    }
  });

  return Array.from(values);
};

// Sort options
type SortOption = 'id' | 'color' | 'cost' | 'rank';

// Filter Control component
const FilterControls = memo(
  ({
    searchQuery,
    setSearchQuery,
    selectedRarities,
    toggleRarity,
    selectedColors,
    toggleColor,
    selectedOriginalities,
    toggleOriginality,
    availableOriginalities,
    selectedVersions,
    toggleVersion,
    availableVersions,
    selectedSpecies,
    toggleSpecies,
    availableSpecies,
    selectedTypes,
    toggleType,
    selectedCosts,
    toggleCost,
    implementationAvailable,
    showImplemented,
    setShowImplemented,
    showNotImplemented,
    setShowNotImplemented,
    sortBy,
    setSortBy,
  }: {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    selectedRarities: string[];
    toggleRarity: (rarity: string) => void;
    selectedColors: number[];
    toggleColor: (color: number) => void;
    selectedOriginalities: number[];
    toggleOriginality: (originality: number) => void;
    availableOriginalities: number[];
    selectedVersions: number[];
    toggleVersion: (version: number) => void;
    availableVersions: number[];
    selectedSpecies: string[];
    toggleSpecies: (species: string) => void;
    availableSpecies: string[];
    selectedTypes: string[];
    toggleType: (type: string) => void;
    selectedCosts: (number | string)[];
    toggleCost: (cost: number | string) => void;
    implementationAvailable: boolean;
    showImplemented: boolean;
    setShowImplemented: (v: boolean) => void;
    showNotImplemented: boolean;
    setShowNotImplemented: (v: boolean) => void;
    sortBy: SortOption;
    setSortBy: (sort: SortOption) => void;
  }) => {
    const setStandard = useCallback(() => {
      availableVersions
        .filter(
          v => (v >= 6 && !selectedVersions.includes(v)) || (v < 6 && selectedVersions.includes(v))
        )
        .forEach(v => toggleVersion(v));
    }, [availableVersions, selectedVersions, toggleVersion]);
    const isStandardComp = useMemo(() => selectedVersions.every(v => v >= 6), [selectedVersions]);

    const setLegacy = useCallback(() => {
      availableVersions
        .filter(
          v =>
            (v >= 1 && v <= 14 && !selectedVersions.includes(v)) ||
            (v > 14 && selectedVersions.includes(v))
        )
        .forEach(v => toggleVersion(v));
    }, [availableVersions, selectedVersions, toggleVersion]);
    const isLegacyComp = useMemo(
      () => selectedVersions.every(v => v <= 14 && v !== 0),
      [selectedVersions]
    );

    return (
      <>
        <details className="w-full max-w-6xl p-4">
          <summary className="p-2 px-4 bg-gray-900 border border-blue-500 hover:bg-gray-800 text-white rounded-lg cursor-pointer transition-colors">
            表示設定
          </summary>
          <div className="w-full max-w-6xl mt-5">
            {/* 並び順 */}
            <div className="px-4 mb-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-gray-300">並び順:</span>
              {[
                { value: 'id' as const, label: 'カードID' },
                { value: 'color' as const, label: '属性' },
                { value: 'cost' as const, label: 'コスト' },
                { value: 'rank' as const, label: '利用ランキング' },
              ].map(option => (
                <label
                  key={option.value}
                  className={`px-3 py-1 border rounded cursor-pointer ${
                    sortBy === option.value ? 'bg-blue-500 text-white' : 'bg-gray-500'
                  }`}
                >
                  <input
                    type="radio"
                    name="sortBy"
                    value={option.value}
                    checked={sortBy === option.value}
                    onChange={() => setSortBy(option.value)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>

            <fieldset disabled={!implementationAvailable} className="disabled:opacity-50">
              <div className="px-4 my-2 flex items-center">
                <input
                  id="show-implemented"
                  type="checkbox"
                  className="mr-2"
                  checked={showImplemented}
                  onChange={e => setShowImplemented(e.target.checked)}
                />
                <label htmlFor="show-implemented" className="select-none cursor-pointer">
                  効果実装済みを表示
                </label>
              </div>
              <div className="px-4 my-2 flex items-center">
                <input
                  id="show-not-implemented"
                  type="checkbox"
                  className="mr-2"
                  checked={showNotImplemented}
                  onChange={e => setShowNotImplemented(e.target.checked)}
                />
                <label htmlFor="show-not-implemented" className="select-none cursor-pointer">
                  効果未実装を表示
                </label>
              </div>
            </fieldset>
            {/* 検索ボックス */}
            <div className="px-4 my-6">
              <input
                type="text"
                placeholder="カード名や効果テキストで検索"
                className="border-2 border-gray-300 rounded p-2 w-full"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            {/* フィルターコントロール */}
            <div className="px-4 mb-6 flex flex-wrap gap-6">
              {/* レアリティフィルタ */}
              <div className="filter-group">
                <h3 className="font-bold mb-2">レアリティ</h3>
                <div className="flex flex-wrap gap-2">
                  {['c', 'uc', 'r', 'vr', 'sr', 'sp', 'pr'].map(rarity => (
                    <button
                      key={rarity}
                      className={`px-3 py-1 border rounded ${selectedRarities.includes(rarity) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                      onClick={() => toggleRarity(rarity)}
                    >
                      {rarity.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* 属性フィルタ */}
              <div className="filter-group">
                <h3 className="font-bold mb-2">属性</h3>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5, 6].map(color => (
                    <button
                      key={color}
                      className={`px-3 py-1 border rounded ${selectedColors.includes(color) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                      onClick={() => toggleColor(color)}
                    >
                      {color === 1
                        ? '赤'
                        : color === 2
                          ? '黄'
                          : color === 3
                            ? '青'
                            : color === 4
                              ? '緑'
                              : color === 5
                                ? '紫'
                                : '無色'}
                    </button>
                  ))}
                </div>
              </div>

              {/* OP (Originality) フィルタ */}
              <div className="filter-group">
                <h3 className="font-bold mb-2">オリジナリティ</h3>
                <div className="flex flex-wrap gap-2">
                  {availableOriginalities.map(op => (
                    <button
                      key={op}
                      className={`px-3 py-1 border rounded ${selectedOriginalities.includes(op) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                      onClick={() => toggleOriginality(op)}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              {/* バージョンフィルタ */}
              <div className="filter-group">
                <h3 className="font-bold mb-2">バージョン</h3>
                <div className="flex gap-2 mb-2">
                  <button
                    className={`px-3 py-1 border rounded ${isLegacyComp ? 'bg-green-500 text-white' : 'bg-gray-500'}`}
                    onClick={setLegacy}
                  >
                    Legacy
                  </button>
                  <button
                    className={`px-3 py-1 border rounded ${isStandardComp ? 'bg-green-500 text-white' : 'bg-gray-500'}`}
                    onClick={setStandard}
                  >
                    Standard
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableVersions.map(version => (
                    <button
                      key={version}
                      className={`px-3 py-1 border rounded ${selectedVersions.includes(version) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                      onClick={() => toggleVersion(version)}
                    >
                      {version}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* コストフィルタ */}
            <div className="px-4 mb-6">
              <h3 className="font-bold mb-2">コスト</h3>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4, 5, 6, 7, '7+'].map(cost => (
                  <button
                    key={cost.toString()}
                    className={`px-3 py-1 border rounded ${selectedCosts.includes(cost) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                    onClick={() => toggleCost(cost)}
                  >
                    {cost.toString()}
                  </button>
                ))}
              </div>
            </div>

            {/* 種族フィルタ */}
            <div className="px-4 mb-6">
              <h3 className="font-bold mb-2">種族</h3>
              <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto border p-2 rounded">
                {availableSpecies.map(species => (
                  <button
                    key={species}
                    className={`px-3 py-1 border rounded ${selectedSpecies.includes(species) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                    onClick={() => toggleSpecies(species)}
                  >
                    {species}
                  </button>
                ))}
              </div>
            </div>

            {/* タイプフィルタ */}
            <div className="px-4 mb-6">
              <h3 className="font-bold mb-2">カードタイプ</h3>
              <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto border p-2 rounded">
                {[
                  { name: 'ユニット', value: 'unit' },
                  { name: 'トリガー', value: 'trigger' },
                  { name: 'インターセプト', value: 'intercept' },
                  { name: '進化', value: 'advanced_unit' },
                ].map(type => (
                  <button
                    key={type.value}
                    className={`px-3 py-1 border rounded ${selectedTypes.includes(type.value) ? 'bg-blue-500 text-white' : 'bg-gray-500'}`}
                    onClick={() => toggleType(type.value)}
                  >
                    {type.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </details>
      </>
    );
  }
);

// Set display name for the filter controls
FilterControls.displayName = 'FilterControls';

// Deck View component
const DeckView = memo(
  ({
    deck,
    jokers,
    handleCardClick,
    handleJokerClick,
    onOpenJokerDialog,
  }: {
    deck: string[];
    jokers: string[];
    handleCardClick: (index: number) => void;
    handleJokerClick: (index: number) => void;
    onOpenJokerDialog: () => void;
  }) => {
    // デッキを2行に分割 (前半20枚、後半20枚)
    const firstRow = deck.slice(0, 20);
    const secondRow = deck.slice(20, 40);

    const renderRow = (cards: string[], startIndex: number) => (
      <div className="flex gap-2 justify-start">
        {cards.map((catalogId, index) => {
          const actualIndex = startIndex + index;
          const card: ICard = {
            id: `deck-${catalogId}-${actualIndex}`,
            catalogId,
            lv: 1,
          };

          return (
            <div key={`deck-${catalogId}-${actualIndex}`} className="flex-shrink-0">
              <MemoizedCardView card={card} onClick={() => handleCardClick(actualIndex)} />
            </div>
          );
        })}
      </div>
    );

    const renderJokerSlot = (index: 0 | 1) => {
      const catalogId = jokers[index];

      // JOKERが設定されている場合
      if (catalogId) {
        const card: ICard = {
          id: `joker-${catalogId}-${index}`,
          catalogId,
          lv: 1,
        };
        return (
          <div key={`joker-${index}`} className="flex-shrink-0">
            <MemoizedCardView card={card} onClick={() => handleJokerClick(index)} />
          </div>
        );
      }

      // 空のJOKERスロット
      return (
        <div
          key={`joker-empty-${index}`}
          className="flex-shrink-0 w-19 h-26 border-2 border-dashed border-gray-500 rounded flex items-center justify-center cursor-pointer hover:border-gray-300 transition-colors"
          onClick={onOpenJokerDialog}
        >
          <span className="text-gray-400 text-xs font-bold">JOKER</span>
        </div>
      );
    };

    return (
      <div className="flex gap-4">
        {/* JOKER枠（左端の縦2スロット） */}
        <div className="flex flex-col gap-2 flex-shrink-0">
          {renderJokerSlot(0)}
          {renderJokerSlot(1)}
        </div>

        {/* 既存のカード40枚表示 */}
        <div className="flex flex-col gap-2">
          {renderRow(firstRow, 0)}
          {renderRow(secondRow, 20)}
        </div>
      </div>
    );
  }
);

// Set display name for the deck view
DeckView.displayName = 'DeckView';

type DeckBuilderProps = {
  implementedIds: string[] | null;
  opMap: Record<string, number>;
};

export const DeckBuilder = ({ implementedIds, opMap }: DeckBuilderProps) => {
  const router = useRouter();
  const [isRetrying, startRetry] = useTransition();
  const implemented = useMemo(
    () => (implementedIds === null ? null : new Set(implementedIds)),
    [implementedIds]
  );
  // useDeck hook for Supabase/LocalStorage deck management
  const {
    decks,
    mainDeck: savedMainDeck,
    saveDeck: saveDeckToStorage,
    setMainDeck,
    isLoading: isDeckLoading,
  } = useDeck();

  // Dialog visibility states
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);

  const [listOffset, setListOffset] = useState(0);
  const deckViewRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);

  // Deck state
  const [deck, setDeck] = useState<string[]>(STARTER_DECK);

  // JOKER state
  const [jokers, setJokers] = useState<string[]>([]);
  const [jokerDialogOpen, setJokerDialogOpen] = useState(false);

  // 表示設定の開閉やデッキ名の折り返しで、一覧の先頭位置が変わる。
  useLayoutEffect(() => {
    const header = deckViewRef.current;
    const filters = filtersRef.current;
    if (!header || !filters) return;
    const observer = new ResizeObserver(() => {
      setListOffset(filters.getBoundingClientRect().bottom + window.scrollY);
    });
    observer.observe(header);
    observer.observe(filters);
    return () => observer.disconnect();
  }, []);

  // Current deck info - if loaded from saved decks
  const [currentDeckTitle, setCurrentDeckTitle] = useState<string | null>(null);
  const [currentDeckId, setCurrentDeckId] = useState<string | null>(null);

  // Card search and filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRarities, setSelectedRarities] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<number[]>([]);
  const [selectedSpecies, setSelectedSpecies] = useState<string[]>([]);
  const [selectedOriginalities, setSelectedOriginalities] = useState<number[]>([]);
  const [selectedVersions, setSelectedVersions] = useState<number[]>([
    6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28,
  ]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedCosts, setSelectedCosts] = useState<(number | string)[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('id');

  // Available filter options (computed once from static catalog data)
  const availableSpecies = useMemo(() => getUniqueValues(catalog => catalog.species).sort(), []);
  const availableOriginalities = useMemo(() => [0, 1, 2, 4, 8], []);
  const availableVersions = useMemo(
    () => getUniqueValues(catalog => catalog.info.version).sort((a, b) => a - b),
    []
  );

  // Deck preview state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // 効果実装済みのみ表示フラグ
  const [showImplemented, setShowImplemented] = useState(true);
  const [showNotImplemented, setShowNotImplemented] = useState(false);

  // テスト用フラグ
  const searchParams = useSearchParams();
  const limitBreak = Boolean(searchParams.get('limitbreak'));

  // Load main deck from useDeck (Supabase or LocalStorage)
  // React recommended pattern: store previous props to detect changes during render
  const [prevSavedDeck, setPrevSavedDeck] = useState(savedMainDeck);
  if (savedMainDeck !== prevSavedDeck) {
    setPrevSavedDeck(savedMainDeck);
    if (!isDeckLoading && savedMainDeck) {
      setDeck(savedMainDeck.cards);
      setJokers(savedMainDeck.jokers || []);
      setCurrentDeckTitle(savedMainDeck.title);
      setCurrentDeckId(savedMainDeck.id);
    }
  }

  const handleCardClick = useCallback((index: number) => {
    setDeck(prev => {
      const newDeck = [...prev];
      newDeck.splice(index, 1);
      return newDeck;
    });
  }, []);

  const addToDeck = useCallback(
    (catalogId: string) => {
      setDeck(prevDeck => {
        const count = prevDeck.filter(id => id === catalogId).length;
        if ((limitBreak || prevDeck.length < 40) && count < 3) {
          return [...prevDeck, catalogId];
        }
        return prevDeck;
      });
    },
    [limitBreak]
  );

  // JOKER削除ハンドラー
  const handleJokerClick = useCallback((index: number) => {
    setJokers(prev => {
      const newJokers = [...prev];
      newJokers.splice(index, 1);
      return newJokers;
    });
  }, []);

  // JOKER選択ハンドラー
  const handleSelectJoker = useCallback(
    (catalogId: string) => {
      if (jokers.length < 2) {
        setJokers(prev => [...prev, catalogId]);
        setJokerDialogOpen(false);
      } else {
        alert('JOKERは最大2枚までです。');
      }
    },
    [jokers]
  );

  // JOKER追加ボタンのハンドラー
  const handleOpenJokerDialog = useCallback(() => {
    if (jokers.length >= 2) {
      alert('JOKERは最大2枚までです。既存のJOKERをクリックして削除してください。');
    } else {
      setJokerDialogOpen(true);
    }
  }, [jokers]);

  // Toggle filter selection - all memoized with useCallback
  const toggleRarity = useCallback((rarity: string) => {
    setSelectedRarities(prev =>
      prev.includes(rarity) ? prev.filter(r => r !== rarity) : [...prev, rarity]
    );
  }, []);

  const toggleColor = useCallback((color: number) => {
    setSelectedColors(prev =>
      prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color]
    );
  }, []);

  const toggleSpecies = useCallback((species: string) => {
    setSelectedSpecies(prev =>
      prev.includes(species) ? prev.filter(s => s !== species) : [...prev, species]
    );
  }, []);

  const toggleOriginality = useCallback((originality: number) => {
    setSelectedOriginalities(prev =>
      prev.includes(originality) ? prev.filter(o => o !== originality) : [...prev, originality]
    );
  }, []);

  const toggleVersion = useCallback((version: number) => {
    setSelectedVersions(prev =>
      prev.includes(version) ? prev.filter(v => v !== version) : [...prev, version]
    );
  }, []);

  const toggleType = useCallback((type: string) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  }, []);

  const toggleCost = useCallback((cost: number | string) => {
    setSelectedCosts(prev =>
      prev.includes(cost) ? prev.filter(c => c !== cost) : [...prev, cost]
    );
  }, []);

  // Callback for search input changes
  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);

  // 同名カードのrank情報を取得するためのマップを構築
  const nameToRankOrder = useMemo(() => {
    const map = new Map<string, number>();
    master.forEach(catalog => {
      if (catalog.rank && !map.has(catalog.name)) {
        map.set(catalog.name, catalog.rank.order);
      }
    });
    return map;
  }, []);

  // Filtered catalog data
  const filteredCatalogs = useMemo(() => {
    let catalogs = Array.from(master.values()).filter(catalog => {
      // visible: 0 を除外
      if (catalog.visible === 0) return false;

      // Search query filter
      const matchesSearch =
        searchQuery === '' ||
        catalog.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        catalog.ability.toLowerCase().includes(searchQuery.toLowerCase());

      // Rarity filter
      const matchesRarity =
        selectedRarities.length === 0 || selectedRarities.includes(catalog.rarity);

      // Color filter
      const matchesColor = selectedColors.length === 0 || selectedColors.includes(catalog.color);

      // Species filter
      const matchesSpecies =
        selectedSpecies.length === 0 ||
        (catalog.species && catalog.species.some(s => selectedSpecies.includes(s)));

      // Originality filter
      const matchesOriginality =
        selectedOriginalities.length === 0 ||
        selectedOriginalities.includes(opMap[catalog.id] ?? 0);

      // Version filter
      const matchesVersion =
        selectedVersions.length === 0 || selectedVersions.includes(catalog.info.version);

      // Type filter
      const matchesType = selectedTypes.length === 0 || selectedTypes.includes(catalog.type);

      // Cost filter
      const matchesCost =
        selectedCosts.length === 0 ||
        selectedCosts.some(cost => {
          if (cost === '7+') {
            return catalog.cost >= 7;
          }
          return catalog.cost === cost;
        });

      return (
        matchesSearch &&
        matchesRarity &&
        matchesColor &&
        matchesSpecies &&
        matchesOriginality &&
        matchesVersion &&
        matchesType &&
        matchesCost
      );
    });

    if (implemented !== null) {
      catalogs = catalogs.filter(catalog =>
        implemented.has(catalog.id) ? showImplemented : showNotImplemented
      );
    }

    // ソート処理
    catalogs.sort((a, b) => {
      switch (sortBy) {
        case 'id':
          return a.id.localeCompare(b.id);
        case 'color':
          return a.color - b.color;
        case 'cost':
          return a.cost - b.cost;
        case 'rank': {
          // rankがない場合は同名カードのrankを参照
          const aOrder = a.rank?.order ?? nameToRankOrder.get(a.name) ?? Infinity;
          const bOrder = b.rank?.order ?? nameToRankOrder.get(b.name) ?? Infinity;
          return aOrder - bOrder;
        }
        default:
          return 0;
      }
    });

    return catalogs;
  }, [
    implemented,
    searchQuery,
    selectedRarities,
    selectedColors,
    selectedSpecies,
    selectedOriginalities,
    selectedVersions,
    selectedTypes,
    selectedCosts,
    showImplemented,
    showNotImplemented,
    sortBy,
    nameToRankOrder,
    opMap,
  ]);

  const handleOpenSaveDialog = useCallback(() => {
    // 保存ダイアログはデッキインポートも兼ねるため、枚数に関わらず開く（保存可否はダイアログ側で判定）
    setSaveDialogOpen(true);
  }, []);

  const handleSaveDeck = useCallback(
    async (target: DeckSaveTarget, isMainDeck: boolean) => {
      if (deck.length !== 40) throw new Error('デッキは40枚必要です。');
      const savedDeck = await saveDeckToStorage(target, deck, jokers, isMainDeck);
      setCurrentDeckTitle(savedDeck.title);
      setCurrentDeckId(savedDeck.id);
      alert(
        `デッキ「${savedDeck.title}」が保存されました。${isMainDeck ? '（メインデッキに設定されました）' : ''}`
      );
    },
    [deck, jokers, saveDeckToStorage]
  );

  const sortDeck = useCallback(() => {
    setDeck(prevDeck => {
      // タイプごとにカードを分類
      const typeCategories = ['unit_and_advanced', 'trigger', 'intercept'];
      const cardsByType: Record<string, string[]> = {
        unit_and_advanced: [],
        trigger: [],
        intercept: [],
      };

      // タイプごとに分類
      prevDeck.forEach(catalogId => {
        const catalog = master.get(catalogId);
        if (!catalog) return;

        if (catalog.type === 'unit' || catalog.type === 'advanced_unit') {
          cardsByType.unit_and_advanced.push(catalogId);
        } else if (catalog.type === 'intercept') {
          cardsByType.intercept.push(catalogId);
        } else if (catalog.type === 'trigger') {
          cardsByType.trigger.push(catalogId);
        }
      });

      // 各タイプ内でカラーごとに分類してからソート
      const sortedDeck: string[] = [];

      // 各タイプを処理
      typeCategories.forEach(typeCategory => {
        // カラーごとにグループ化
        const cardsByColor: Record<number, string[]> = {};

        cardsByType[typeCategory].forEach(catalogId => {
          const catalog = master.get(catalogId);
          if (!catalog) return;

          const color = catalog.color;
          if (!cardsByColor[color]) {
            cardsByColor[color] = [];
          }
          cardsByColor[color].push(catalogId);
        });

        // カラー順に並べ替えて、各カラー内でcatalogIdをソート
        Object.keys(cardsByColor)
          .map(Number)
          .sort((a, b) => a - b)
          .forEach(color => {
            const cardsOfColor = cardsByColor[color];
            sortedDeck.push(...cardsOfColor.sort((a, b) => a.localeCompare(b)));
          });
      });

      return sortedDeck;
    });
  }, []);

  const resetDeck = useCallback(() => {
    // 既に空の場合はスターターデッキを再セットする
    const isEmpty = deck.length === 0;
    setDeck(isEmpty ? STARTER_DECK : []);
    setJokers(isEmpty ? STARTER_JOKERS : []);
  }, [deck]);

  const handleSelectDeck = useCallback(
    async (deckId: string) => {
      try {
        await setMainDeck(deckId);
        setLoadDialogOpen(false);
      } catch (error) {
        console.error('メインデッキ設定エラー:', error);
        alert('メインデッキの設定に失敗しました');
      }
    },
    [setMainDeck]
  );

  return (
    <div className={`w-full flex flex-col justify-center ${defaultUIColors.text.primary}`}>
      <CardDetailWindow />
      <div
        ref={deckViewRef}
        className="w-full flex flex-col items-center justify-center sticky top-0 z-10 bg-gray-800 bg-opacity-90 p-4 shadow-lg"
      >
        <div className="w-full overflow-x-auto px-4">
          <div className="inline-block">
            <DeckView
              deck={deck}
              jokers={jokers}
              handleCardClick={handleCardClick}
              handleJokerClick={handleJokerClick}
              onOpenJokerDialog={handleOpenJokerDialog}
            />
          </div>
        </div>

        <div className="items-center justify-center flex flex-wrap my-2 gap-2">
          <div className="px-3 py-1 border text-white rounded bg-gray-500 whitespace-nowrap">
            originality {originality([...deck, ...jokers], opMap)}pts.
          </div>
          <Button
            colorScheme="blue"
            size="md"
            className="whitespace-nowrap"
            onClick={handleOpenSaveDialog}
          >
            保存する
          </Button>
          <Button colorScheme="gray" size="md" className="whitespace-nowrap" onClick={sortDeck}>
            ソート
          </Button>
          <Button colorScheme="red" size="md" className="whitespace-nowrap" onClick={resetDeck}>
            デッキをリセット
          </Button>
          <Button
            colorScheme="green"
            size="md"
            className="whitespace-nowrap"
            onClick={() => setLoadDialogOpen(true)}
          >
            デッキ一覧
          </Button>
          <Button
            colorScheme="dark"
            size="md"
            className="whitespace-nowrap"
            onClick={() => setIsPreviewOpen(true)}
          >
            プレビュー
          </Button>
          {currentDeckTitle && (
            <span className="ml-2 text-gray-300">
              現在のデッキ: {currentDeckTitle}
              {currentDeckId === savedMainDeck?.id && (
                <span className="ml-2 bg-yellow-600 text-white text-xs px-2 py-1 rounded">
                  メイン
                </span>
              )}
            </span>
          )}
        </div>
      </div>

      <div ref={filtersRef} className="w-full flex flex-col items-center">
        {implemented === null && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-3 mx-4 mt-4 p-3 rounded bg-amber-950 text-amber-100"
          >
            <span>
              効果の実装状況を取得できませんでした。実装状況による絞り込みを一時停止しています。
            </span>
            <button
              type="button"
              className="rounded border px-3 py-1 disabled:opacity-60"
              disabled={isRetrying}
              onClick={() => startRetry(() => router.refresh())}
            >
              {isRetrying ? '取得中…' : '再試行'}
            </button>
          </div>
        )}
        <FilterControls
          implementationAvailable={implemented !== null}
          searchQuery={searchQuery}
          setSearchQuery={handleSearchChange}
          selectedRarities={selectedRarities}
          toggleRarity={toggleRarity}
          selectedColors={selectedColors}
          toggleColor={toggleColor}
          selectedOriginalities={selectedOriginalities}
          toggleOriginality={toggleOriginality}
          availableOriginalities={availableOriginalities}
          selectedVersions={selectedVersions}
          toggleVersion={toggleVersion}
          availableVersions={availableVersions}
          selectedSpecies={selectedSpecies}
          toggleSpecies={toggleSpecies}
          availableSpecies={availableSpecies}
          selectedTypes={selectedTypes}
          toggleType={toggleType}
          selectedCosts={selectedCosts}
          toggleCost={toggleCost}
          showImplemented={showImplemented}
          setShowImplemented={setShowImplemented}
          showNotImplemented={showNotImplemented}
          setShowNotImplemented={setShowNotImplemented}
          sortBy={sortBy}
          setSortBy={setSortBy}
        />
      </div>
      {filteredCatalogs.length === 0 ? (
        <p className="p-4 text-center">条件に一致するカードがありません。</p>
      ) : (
        <VirtualCardList
          catalogs={filteredCatalogs}
          addToDeck={addToDeck}
          scrollMargin={listOffset}
        />
      )}
      {/* Deck Management Dialogs */}
      <JokerSelectDialog
        isOpen={jokerDialogOpen}
        onClose={() => setJokerDialogOpen(false)}
        onSelect={handleSelectJoker}
        selectedJokers={jokers}
      />

      <DeckSaveDialog
        isOpen={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
        onSave={handleSaveDeck}
        deck={deck}
        jokers={jokers}
      />

      <DeckListModal
        isOpen={loadDialogOpen}
        onClose={() => setLoadDialogOpen(false)}
        decks={decks}
        mainDeckId={savedMainDeck?.id ?? null}
        onSelectDeck={handleSelectDeck}
        originalityMap={opMap}
        isOriginalityLoading={Object.keys(opMap).length === 0}
      />

      {isPreviewOpen && (
        <DeckPreview deck={{ cards: deck, jokers }} onClose={() => setIsPreviewOpen(false)} />
      )}
    </div>
  );
};
