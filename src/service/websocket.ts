import {
  Message,
  RequestPayload,
  ResponsePayload,
  ErrorPayload,
  PlayerDisconnectedPayload,
  PlayerReconnectedPayload,
} from '@/submodule/suit/types';
import { ErrorCode, ErrorMessage } from '@/submodule/suit/constant/error';
import EventEmitter from 'events';

class WebSocketService extends EventEmitter {
  private readonly socket?: WebSocket;
  private errorHandler?: (message: string, title?: string, onConfirm?: () => void) => void;
  private warningHandler?: (message: string, title?: string, onConfirm?: () => void) => void;
  private disconnectHandler?: (isWaitingReconnect: boolean) => void;
  private matchingErrorHandler: ((errorCode: ErrorCode) => void) | null = null;

  constructor(url: string) {
    super();
    // Next.js のサーバー描画では、ブラウザ用の接続を開始しない。
    if (typeof window === 'undefined') return;
    this.socket = new WebSocket(url);

    this.socket.addEventListener('open', () => {
      this.emit('open');
    });

    this.socket.addEventListener('close', () => {
      this.emit('close');
      throw Error('WebSocket Connection Closed.');
    });

    this.socket.addEventListener('message', (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data);
      console.log(message);

      // エラー通知の処理
      if (message.action?.type === 'error') {
        this.handleError(message.payload);
        return;
      }

      // プレイヤー切断通知の処理
      if (message.action?.type === 'disconnected') {
        this.handlePlayerDisconnected(message.payload);
        return;
      }

      // プレイヤー再接続通知の処理
      if (message.action?.type === 'reconnected') {
        this.handlePlayerReconnected(message.payload);
        return;
      }

      // 通常のゲームメッセージ
      this.emit('message', message);
    });
  }

  isConnected(): boolean {
    return this.socket !== undefined && this.socket.readyState === WebSocket.OPEN;
  }

  /**
   * エラーハンドラーを設定
   */
  setErrorHandler(
    handler: (message: string, title?: string, onConfirm?: () => void) => void
  ): void {
    this.errorHandler = handler;
  }

  /**
   * 警告ハンドラーを設定
   */
  setWarningHandler(
    handler: (message: string, title?: string, onConfirm?: () => void) => void
  ): void {
    this.warningHandler = handler;
  }

  /**
   * 切断ハンドラーを設定
   */
  setDisconnectHandler(handler: (isWaitingReconnect: boolean) => void): void {
    this.disconnectHandler = handler;
  }

  /**
   * マッチングエラーハンドラーを設定
   */
  setMatchingErrorHandler(handler: ((errorCode: ErrorCode) => void) | null): void {
    this.matchingErrorHandler = handler;
  }

  // メッセージをサーバに送る
  // 主にゲーム内で利用
  send(message: Message): void {
    const socket = this.socket;
    if (!socket) return;
    if (this.isConnected()) {
      socket.send(JSON.stringify(message));
    } else {
      this.once('open', () => {
        socket.send(JSON.stringify(message));
      });
    }
  }

  // あるメッセージに対してサーバ側の応答を待たす
  // 主にゲーム外で利用
  async request<T extends RequestPayload, R extends ResponsePayload>(
    message: Message<T>
  ): Promise<Message<R>> {
    const socket = this.socket;
    if (!socket) throw new Error('WebSocket requests require a browser');
    const doSend = () => socket.send(JSON.stringify(message));

    if (this.isConnected()) {
      doSend();
    } else {
      await new Promise<void>(resolve => {
        this.once('open', () => {
          doSend();
          resolve();
        });
      });
    }

    return await new Promise((resolve, reject) => {
      const handler = (e: MessageEvent): void => {
        try {
          const response = JSON.parse(e.data) as Message<R>;
          const { payload } = response;
          if ('requestId' in payload) {
            socket.removeEventListener('message', handler);
            resolve(response);
          }
        } catch (e) {
          socket.removeEventListener('message', handler);
          reject(e);
        }
      };

      socket.addEventListener('message', handler);
    });
  }

  /**
   * エラー通知を処理
   */
  private handleError(payload: ErrorPayload): void {
    const userMessage = ErrorMessage[payload.errorCode] || 'エラーが発生しました';
    console.error(`[${payload.errorCode}] ${payload.message}`, payload.details);

    // マッチングエラーの場合、専用ハンドラーを呼び出して終了
    if (payload.errorCode.startsWith('MATCHING') && this.matchingErrorHandler) {
      this.matchingErrorHandler(payload.errorCode);
      return; // 二重呼び出しを防止
    }

    if (this.errorHandler) {
      this.errorHandler(userMessage);
    } else {
      // フォールバック: ハンドラーが設定されていない場合はalertを使用
      alert(userMessage);
    }
  }

  /**
   * プレイヤー切断通知を処理
   */
  private handlePlayerDisconnected(payload: PlayerDisconnectedPayload): void {
    console.warn('Player disconnected:', payload);

    if (payload.roomWillClose) {
      // ルームが閉じられる場合はエラーオーバーレイを表示
      const message = '対戦相手が切断しました。\nルームが閉じられます。';
      const onConfirm = () => {
        setTimeout(() => {
          window.location.href = '/entrance';
        }, 500);
      };

      if (this.warningHandler) {
        this.warningHandler(message, '接続が切断されました', onConfirm);
      } else {
        // フォールバック
        alert(message);
        setTimeout(() => {
          window.location.href = '/entrance';
        }, 2000);
      }
    } else {
      // 復帰待ちの場合はLoadingOverlayを表示
      if (this.disconnectHandler) {
        this.disconnectHandler(true);
      } else {
        // フォールバック
        alert('対戦相手が切断しました。復帰を待機しています...');
      }
    }
  }

  /**
   * プレイヤー再接続通知を処理
   */
  private handlePlayerReconnected(payload: PlayerReconnectedPayload): void {
    console.log('Player reconnected:', payload);

    // LoadingOverlayを閉じる
    if (this.disconnectHandler) {
      this.disconnectHandler(false);
    }
  }
}

export const webSocketService = new WebSocketService(
  `${process.env.NEXT_PUBLIC_SECURE_CONNECTION === 'true' ? 'wss://' : 'ws://'}${process.env.NEXT_PUBLIC_SERVER_HOST}`
);
