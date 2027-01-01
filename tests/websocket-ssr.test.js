import { expect, test } from 'bun:test';

test('サーバー描画では WebSocket を生成せず、接続待ちの処理も残さない', async () => {
  const original = globalThis.WebSocket;
  try {
    globalThis.WebSocket = undefined;
    const { webSocketService } = await import('../src/service/websocket');
    expect(webSocketService.isConnected()).toBe(false);
    webSocketService.send({});
    await expect(webSocketService.request({})).rejects.toThrow(
      'WebSocket requests require a browser'
    );
    expect(webSocketService.listenerCount('open')).toBe(0);
  } finally {
    globalThis.WebSocket = original;
  }
});
