import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BattleIconsView } from '../src/component/ui/BattleIconsView';
import { getIconPage, getUnitAbilities } from '../src/component/ui/unitAbilities';

const keyword = name => ({ count: 0, event: undefined, effect: { type: 'keyword', name } });
const unit = {
  hasBootAbility: true,
  isBooted: false,
  delta: ['起動', '行動制限', '貫通', '不屈', '加護', '沈黙'].map(keyword),
};

test('2ページ目で6個から5個に減っても、次のタイマーを待たずに残りを表示する', () => {
  const { icons } = getUnitAbilities(unit, true);
  expect(getIconPage(icons, 1).visible.map(icon => icon.name)).toEqual(['加護']);
  expect(icons[3].disabled).toBe(true);
  const reduced = getUnitAbilities({ ...unit, delta: unit.delta.slice(0, 5) }, true);
  expect(getIconPage(reduced.icons, 1)).toEqual({ visible: reduced.icons, rotate: false });
  expect(reduced.icons.every(icon => !icon.disabled)).toBe(true);
  expect(getIconPage([], 1)).toEqual({ visible: [], rotate: false });
});

test('沈黙と行動制限は暗くせず、重複を除いた能力アイコンだけを暗くする', () => {
  const delta = ['起動', '貫通', '貫通', '沈黙', '行動制限'].map(keyword);
  const { icons, canBoot } = getUnitAbilities({ ...unit, delta, canBoot: true }, true);
  expect(canBoot).toBe(false);
  const html = renderToStaticMarkup(createElement(BattleIconsView, { icons }));
  const images = html.match(/<img[^>]*>/g);
  expect(images).toHaveLength(4);
  expect(
    images.filter(img => img.includes('brightness-50')).map(img => img.match(/alt="([^"]+)"/)[1])
  ).toEqual(['起動', '貫通']);
});

test('起動ボタンとアイコンで手番・使用済み・サーバー判定を共有し、古い記録でも表示できる', () => {
  const ready = { ...unit, delta: [keyword('起動')] };
  for (const [data, turn, allowed] of [
    [ready, true, true],
    [{ ...ready, canBoot: false }, true, false],
    [{ ...ready, canBoot: true }, true, true],
    [{ ...ready, isBooted: true }, true, false],
    [ready, false, false],
  ]) {
    const { icons, canBoot } = getUnitAbilities(data, turn);
    expect(canBoot).toBe(allowed);
    expect(icons[0].disabled).toBe(!allowed);
  }
  expect(getUnitAbilities({ isBooted: false }, true).canBoot).toBeUndefined();
});

test('行動制限・沈黙・起動を先頭に固定し、残りは付与順で並べる', () => {
  const names = list =>
    getUnitAbilities({ ...unit, delta: list.map(keyword) }, true).icons.map(icon => icon.name);
  expect(names(['加護', '沈黙', '不屈', '起動', '貫通', '行動制限'])).toEqual([
    '行動制限',
    '沈黙',
    '起動',
    '加護',
    '不屈',
    '貫通',
  ]);
  expect(names(['貫通', '沈黙', '加護'])).toEqual(['沈黙', '貫通', '加護']);
  expect(names(['不屈', '貫通', '加護'])).toEqual(['不屈', '貫通', '加護']);
});
