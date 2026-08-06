import type { BackendResponse, ChatTurn, ModelDescriptor, StreamHandlers } from '../types';

export type ChatBackend = {
  readonly id: string;
  readonly label: string;
  initialize(model: ModelDescriptor): Promise<void>;
  streamReply(
    args: {
      model: ModelDescriptor;
      history: ChatTurn[];
      systemInstruction: string;
      thinkingEnabled: boolean;
    } & StreamHandlers
  ): Promise<BackendResponse>;
  cancel?(): void;
  dispose?(): Promise<void> | void;
};
