'use client';

import Image from 'next/image';
import React, { useState, useEffect } from 'react';
import { Tooltip } from 'react-tooltip';
import keywordsData from '../../submodule/suit/catalog/keywords.json';
import { getIconPage, type BattleIcon } from './unitAbilities';

interface BattleIconsViewProps {
  icons: BattleIcon[];
}

const BattleIconsViewComponent = ({ icons }: BattleIconsViewProps) => {
  // ページ数が減った描画でも、必ず現在のアイコン数から有効なページを求める。
  const [second, setSecond] = useState(0);
  const { visible, rotate } = getIconPage(icons, second);
  useEffect(() => {
    if (!rotate) return;
    const tick = () => setSecond(Math.floor(Date.now() / 1000));
    tick();
    const intervalId = setInterval(tick, 1000);
    return () => clearInterval(intervalId);
  }, [rotate]);

  if (visible.length === 0) return null;

  return (
    <div className="absolute flex justify-center w-32 h-6 mb-1 bottom-[48px]">
      <div className="flex flex-row justify-start items-center w-[120px]">
        {visible.map(({ name: item, disabled }) => (
          <Image
            key={item}
            src={
              keywordsData.find(k => k.title === item)?.['no-image']
                ? '/image/icon/no-image.png'
                : `/image/icon/${item}.png`
            }
            alt={item}
            width={24}
            height={24}
            className={disabled ? 'inline-block z-0 brightness-50' : 'inline-block z-0'}
            data-tooltip-id={`keyword-tooltip-${item}`}
          />
        ))}
      </div>

      {/* Add tooltips for each icon */}
      {visible.map(({ name: item }) => {
        const keyword = keywordsData.find(k => k.title === item);
        return (
          <Tooltip
            key={`tooltip-${item}`}
            id={`keyword-tooltip-${item}`}
            place="top"
            className="z-1 max-w-xs"
          >
            {keyword ? <BattleIconDetail name={keyword.title} /> : item}
          </Tooltip>
        );
      })}
    </div>
  );
};

export const BattleIconDetail = ({ name }: { name: string }) => {
  const keyword = keywordsData.find(k => k.title === name);
  if (keyword === undefined) return null;

  return (
    <div className="p-1">
      <div className="flex items-center mb-1">
        <Image
          src={
            keyword['no-image'] ? '/image/icon/no-image.png' : `/image/icon/${keyword.title}.png`
          }
          alt=""
          width={24}
          height={24}
          className="inline-block mr-2"
        />
        <div className="font-bold text-lg">{keyword.title}</div>
      </div>
      {keyword.text && <div className="italic">&quot;{keyword.text}&quot;</div>}
      <div className="border-t-1 py-1 my-1">{keyword.description}</div>
    </div>
  );
};

export const BattleIconsView = React.memo(BattleIconsViewComponent);
