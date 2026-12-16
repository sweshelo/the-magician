import { getImageUrl } from '@/helper/image';
import master from '@/submodule/suit/catalog/catalog';

const JOKER_TABLE = [
  { suffix: '1st', color: 'border-cyan-500' },
  { suffix: '2nd', color: 'border-yellow-500' },
];

interface DeckCardGridProps {
  cards: string[];
  jokers?: string[];
}

export const DeckCardGrid = ({ cards, jokers }: DeckCardGridProps) => {
  // 編集中も40枚分の行数を基準にし、カードの大きさを一定に保つ。
  const rows = `round(up, ${Math.max(40, cards.length)} / var(--columns), 1)`;
  const gap = '0.5rem';
  const columnGaps = `(var(--columns) - 1) * ${gap}`;
  const cardHeight = `(100cqh - (${rows} - 1) * ${gap}) / ${rows}`;
  const cardWidth = `calc((100% - ${columnGaps}) / var(--columns))`;

  return (
    <>
      <div className="flex h-[43rem] min-h-0 w-full max-w-[76.5rem] overflow-y-auto border-y-3 border-white bg-slate-800/35 p-2 [container-type:size] sm:p-4">
        <div
          className="m-auto flex w-full flex-wrap justify-center [--columns:8] landscape:[--columns:10] max-[32rem]:[@media(min-height:40rem)]:[--columns:5]"
          style={{
            gap,
            maxWidth: `calc(${cardHeight} * 28 / 39 * var(--columns) + ${columnGaps})`,
          }}
        >
          {cards.map((catalogId, index) => (
            <div
              key={`deck-preview-${catalogId}-${index}`}
              className="dnd-clickable aspect-[28/39] rounded border-2 border-slate-600"
              style={{
                width: cardWidth,
                backgroundImage: `url(${getImageUrl(catalogId)})`,
                backgroundSize: 'cover',
              }}
            />
          ))}
        </div>
      </div>
      {jokers && jokers.length > 0 && (
        <div className="my-1 flex w-full shrink-0 flex-col items-center gap-2 sm:my-2">
          <div className="text-center text-lg">JOKER</div>
          <div className="flex w-full flex-wrap justify-center gap-2 sm:gap-6">
            {jokers.map((catalogId, index) => {
              return (
                <div
                  key={catalogId}
                  className={`w-full max-w-90 border ${JOKER_TABLE[index].color} px-2 py-1 sm:flex-1`}
                >
                  {JOKER_TABLE[index].suffix}: {master.get(catalogId)?.id}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
