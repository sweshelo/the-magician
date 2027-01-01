// null は取得失敗、空配列は実装済みカードが0件の正常な応答。
export async function getImplementedCardIds(): Promise<string[] | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SECURE_CONNECTION === 'true' ? 'https://' : 'http://'}${process.env.NEXT_PUBLIC_SERVER_HOST}/api/cards`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const ids: unknown = await res.json();
    return Array.isArray(ids) && ids.every(id => typeof id === 'string') ? ids : null;
  } catch {
    return null;
  }
}
