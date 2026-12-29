import { useSystemContext } from '@/hooks/system/hooks';
import master from '@/submodule/suit/catalog/catalog';
import { IAtom, ICard } from '@/submodule/suit/types';

export const BackFlipedCard = ({ card }: { card: ICard | (IAtom & { color: string }) }) => {
  const { setDetailCard, setDetailPosition } = useSystemContext();
  const colors = {
    1: 'red',
    2: 'yellow',
    3: 'blue',
    4: 'green',
    5: 'purple',
  };

  const isAtom = 'color' in card;
  const color = isAtom
    ? card.color
    : colors[master.get(card.catalogId)?.color as keyof typeof colors];

  return (
    <div
      className="w-19 h-26 border-1 border-white rounded-sm bg-gray-800"
      onContextMenu={event => {
        if (isAtom) return;
        event.preventDefault();
        setDetailPosition({ x: event.clientX, y: event.clientY });
        setDetailCard(card);
      }}
      style={{
        backgroundImage: `url('/image/card/back/${color}.png')`,
        backgroundSize: 'cover',
      }}
    />
  );
};
