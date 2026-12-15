'use client';

import { SettingsGroup } from '@/component/interface/settingsGroup';
import { Toggle } from '@/component/interface/toggle';
import { UseFormRegister } from 'react-hook-form';
import { ExtendedRule, RoomCreatorFormParams } from '../type';
import { DEFAULT_ROOM_SETTINGS } from '../../../constants/room';

interface MiscSettingsProps {
  register: UseFormRegister<RoomCreatorFormParams>;
  /** 入力欄の初期値（省略時はルーム作成の既定値） */
  defaults?: ExtendedRule;
}

export const MiscSettings: React.FC<MiscSettingsProps> = ({
  register,
  defaults = DEFAULT_ROOM_SETTINGS.rule,
}) => {
  return (
    <SettingsGroup title="その他の設定">
      <Toggle
        label="ストリクトオーバーライド"
        description="カード名だけでなく、バージョン名もチェック対象とする"
        tooltipId="strict-override"
        registration={register('rule.misc.strictOverride')}
        defaultChecked={defaults.misc.strictOverride}
      />
      <Toggle
        label="タイマー強制"
        description="タイマーが0になると自動でターン終了/マリガン確定になります"
        tooltipId="auto-end-on-timeout"
        registration={register('rule.misc.autoEndOnTimeout')}
        defaultChecked={defaults.misc.autoEndOnTimeout}
      />
      <Toggle
        label="コスト分のダメージ"
        description="[ロケテスト時の仕様] プレイヤーアタックによって受けるライフがユニットのコストと等しくなります"
        tooltipId="damage-cost"
        registration={register('rule.misc.damageAsCost')}
        defaultChecked={defaults.misc.damageAsCost}
      />
    </SettingsGroup>
  );
};
