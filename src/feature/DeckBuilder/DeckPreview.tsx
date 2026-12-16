import { RichButton } from '@/component/ui/RichButton';
import { DeckCardGrid } from '@/component/ui/DeckCardGrid';
import { ReactNode } from 'react';

interface DeckPreviewProps {
  deck: {
    cards: string[];
    jokers?: string[];
  };
  onClose: () => void;
  children?: ReactNode;
}

export const DeckPreview = ({ deck, onClose, children }: DeckPreviewProps) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black p-2 text-white">
      <div className="flex max-h-full w-full max-w-[76.5rem] flex-col items-center">
        <DeckCardGrid cards={deck.cards} jokers={deck.jokers} />
        <div className="mt-3 flex w-full shrink-0 flex-wrap justify-center gap-2">
          <RichButton onClick={onClose}>閉じる</RichButton>
          {children}
        </div>
      </div>
    </div>
  );
};
