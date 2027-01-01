import { afterEach, expect, mock, spyOn, test } from 'bun:test';
import { getImplementedCardIds } from '../src/helper/card';

afterEach(() => mock.restore());

test('実装済みカードの0件と取得失敗を区別し、再取得できる', async () => {
  spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(new Response('[]', { status: 503 }))
    .mockResolvedValueOnce(Response.json({ error: 'invalid' }))
    .mockResolvedValueOnce(Response.json(['A', 123]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json(['A', 'B']));
  for (let i = 0; i < 4; i++) expect(await getImplementedCardIds()).toBeNull();
  expect(await getImplementedCardIds()).toEqual([]);
  expect(await getImplementedCardIds()).toEqual(['A', 'B']);
});
