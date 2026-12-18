import type { IUnit, KeywordEffect } from '@/submodule/suit/types';

type UnitAbilities = Pick<IUnit, 'delta' | 'hasBootAbility' | 'isBooted'> & {
  // 旧サーバー・過去のリプレイ・相手視点のユニットでは省略される。
  canBoot?: boolean;
};

export interface BattleIcon {
  name: KeywordEffect;
  disabled: boolean;
}

export function getUnitAbilities(unit: UnitAbilities, isOwnerTurn: boolean) {
  const keywords = new Set<KeywordEffect>();
  for (const { effect } of unit.delta ?? []) {
    if (effect.type === 'keyword') keywords.add(effect.name);
  }
  const silenced = keywords.has('沈黙');
  const canBoot = unit.hasBootAbility
    ? isOwnerTurn && !silenced && !unit.isBooted && unit.canBoot !== false
    : undefined;

  const icons = Array.from(keywords, name => ({
    name,
    disabled:
      (name === '起動' && canBoot === false) ||
      (silenced && name !== '沈黙' && name !== '行動制限'),
  }));
  return { icons, canBoot };
}

const pageSize = 5;

export function getIconPage(icons: BattleIcon[], second: number) {
  const pages = Math.ceil(icons.length / pageSize);
  const start = pages > 1 ? (second % pages) * pageSize : 0;
  return { visible: icons.slice(start, start + pageSize), rotate: pages > 1 };
}
