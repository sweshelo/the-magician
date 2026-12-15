-- =====================================================
-- matching_modes テーブル（マッチングモード定義）
-- 管理画面（/admin/modes）から追加・編集・削除し、the-fool が定期的に読み込む
-- =====================================================
create table public.matching_modes (
  -- モード ID。作成時に決めて以後変更しない（キュー・対戦ログ・統計で参照される）
  id text primary key check (id ~ '^[a-z][a-z0-9_-]{0,31}$'),
  -- 画面に表示する名前
  display_name text not null check (char_length(display_name) between 1 and 64),
  description text not null default '',
  -- モード選択画面のバッジ [{ "text": "無料", "color": "blue" }]
  tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
  sort_order int not null default 0,
  -- false のときマッチングを受け付けない（一時停止）
  enabled boolean not null default true,
  -- 対戦時にプレイ回数（無料枠・クレジット）を消費するか
  consumes_credit boolean not null default true,
  -- 対戦に適用するルール（suit の Rule 型の全項目。debug を含む）
  rule jsonb not null check (jsonb_typeof(rule) = 'object'),
  -- カード単体の制限（suit の CardRestriction 型。null は制限なし）
  card_restriction jsonb,
  -- デッキ全体の制限（suit の DeckRestriction 型の配列）
  deck_restrictions jsonb not null default '[]'::jsonb check (jsonb_typeof(deck_restrictions) = 'array'),
  -- 特殊ルール [{ "id": "extraDrawOnTurnStart", "params": { ... } }]
  rule_modifiers jsonb not null default '[]'::jsonb check (jsonb_typeof(rule_modifiers) = 'array'),
  -- 削除日時（論理削除。過去の対戦ログが ID を参照しているため行は残す）
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_matching_modes_active on public.matching_modes(sort_order) where deleted_at is null;

-- updated_at を自動更新
create or replace function public.set_matching_modes_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger matching_modes_updated_at
  before update on public.matching_modes
  for each row execute function public.set_matching_modes_updated_at();

-- RLS（読み取りは全員可、書き込みは管理者のみ。物理削除は誰にも許可しない）
alter table public.matching_modes enable row level security;

create policy "Anyone can read matching modes"
  on public.matching_modes for select
  using (true);

create policy "Admins can insert matching modes"
  on public.matching_modes for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    )
  );

create policy "Admins can update matching modes"
  on public.matching_modes for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    )
  );

-- 初期データ（従来の固定モードを移行）
-- limited は廃止。過去の対戦ログで表示名を引けるよう、削除済みとして残す
insert into public.matching_modes
  (id, display_name, description, tags, sort_order, enabled, consumes_credit, rule, card_restriction, deck_restrictions, deleted_at)
values
  (
    'freedom', 'FREEDOM', '制限なし。全カード使用可能。', '[]'::jsonb, 10, true, true,
    '{"system":{"round":10,"turnTime":60,"draw":{"top":2,"override":1,"mulligan":4},"handicap":{"draw":true,"cp":true,"attack":true},"cp":{"init":2,"increase":1,"max":7,"ceil":12,"carryover":false}},"player":{"max":{"life":8,"hand":7,"trigger":4,"field":5}},"misc":{"strictOverride":false,"autoEndOnTimeout":true,"damageAsCost":false},"joker":{"suicide":false,"single":false,"inHand":false,"gauge":0,"lifeDamage":10,"maxTurnEnd":15,"minTurnEnd":2.5},"debug":{"enable":false,"actions":true,"reveal":{"opponent":{"deck":false,"hand":false,"trigger":false,"trash":false},"self":{"deck":false}}}}'::jsonb,
    null, '[]'::jsonb, null
  ),
  (
    'standard', 'STANDARD', 'Ver.1.2以降のカードのみ。同名カード3枚まで。', '[]'::jsonb, 20, true, true,
    '{"system":{"round":10,"turnTime":60,"draw":{"top":2,"override":1,"mulligan":4},"handicap":{"draw":true,"cp":true,"attack":true},"cp":{"init":2,"increase":1,"max":7,"ceil":12,"carryover":false}},"player":{"max":{"life":8,"hand":7,"trigger":4,"field":5}},"misc":{"strictOverride":false,"autoEndOnTimeout":true,"damageAsCost":false},"joker":{"suicide":false,"single":false,"inHand":false,"gauge":0,"lifeDamage":10,"maxTurnEnd":15,"minTurnEnd":2.5},"debug":{"enable":false,"actions":true,"reveal":{"opponent":{"deck":false,"hand":false,"trigger":false,"trash":false},"self":{"deck":false}}}}'::jsonb,
    '{"type":"version","operator":">=","value":6}'::jsonb, '[{"type":"sameNameLimit","max":3}]'::jsonb, null
  ),
  (
    'legacy', 'LEGACY', 'Ver.1.4EX3以前のルール／カードプールに準拠。同名カード3枚まで。', '[]'::jsonb, 30, true, true,
    '{"system":{"round":10,"turnTime":60,"draw":{"top":2,"override":1,"mulligan":4},"handicap":{"draw":true,"cp":true,"attack":true},"cp":{"init":2,"increase":1,"max":7,"ceil":12,"carryover":false}},"player":{"max":{"life":7,"hand":7,"trigger":4,"field":5}},"misc":{"strictOverride":false,"autoEndOnTimeout":true,"damageAsCost":false},"joker":{"suicide":true,"single":true,"inHand":true,"gauge":0,"lifeDamage":15,"maxTurnEnd":15,"minTurnEnd":2.5},"debug":{"enable":false,"actions":true,"reveal":{"opponent":{"deck":false,"hand":false,"trigger":false,"trash":false},"self":{"deck":false}}}}'::jsonb,
    '{"type":"version","operator":"<=","value":14}'::jsonb, '[{"type":"sameNameLimit","max":3}]'::jsonb, null
  ),
  (
    'limited', 'LIMITED', '廃止済み（デッキ合計オリジナリティ100以上）。', '[]'::jsonb, 40, false, false,
    '{"system":{"round":10,"turnTime":60,"draw":{"top":2,"override":1,"mulligan":4},"handicap":{"draw":true,"cp":true,"attack":true},"cp":{"init":2,"increase":1,"max":7,"ceil":12,"carryover":false}},"player":{"max":{"life":8,"hand":7,"trigger":4,"field":5}},"misc":{"strictOverride":false,"autoEndOnTimeout":true,"damageAsCost":false},"joker":{"suicide":false,"single":false,"inHand":false,"gauge":0,"lifeDamage":10,"maxTurnEnd":15,"minTurnEnd":2.5},"debug":{"enable":false,"actions":true,"reveal":{"opponent":{"deck":false,"hand":false,"trigger":false,"trash":false},"self":{"deck":false}}}}'::jsonb,
    null, '[{"type":"sameNameLimit","max":3}]'::jsonb, now()
  )
on conflict (id) do nothing;

-- =====================================================
-- matches テーブルの拡張
-- =====================================================
-- モード ID は最大32文字なので varchar(20) から広げる
alter table public.matches alter column matching_mode type text;
-- 対戦に適用したモード設定の写し（モードを後から編集・削除しても、当時の条件が分かるように）
alter table public.matches add column if not exists matching_mode_snapshot jsonb;
-- 統計・ランキングから除外する対戦（デバッグ操作を許可したモードの対戦など）
alter table public.matches add column if not exists stats_excluded boolean not null default false;

create index if not exists idx_matches_stats_excluded on public.matches(stats_excluded) where stats_excluded;

-- カード使用ランキング集計RPC: 統計から除外した対戦を集計しない
create or replace function public.get_card_usage_ranking()
returns table(card_id text, use_count bigint) as $$
  select
    card_id,
    count(*) as use_count
  from (
    select jsonb_array_elements_text(player1_deck) as card_id
    from public.matches
    where player1_deck is not null
      and jsonb_typeof(player1_deck) = 'array'
      and not stats_excluded
    union all
    select jsonb_array_elements_text(player2_deck) as card_id
    from public.matches
    where player2_deck is not null
      and jsonb_typeof(player2_deck) = 'array'
      and not stats_excluded
  ) as all_cards
  group by card_id
  order by use_count desc;
$$ language sql stable security definer;
