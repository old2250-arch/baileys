import { proto } from '../../WAProto';

export interface AIRichSendOptions {
    quoted?: proto.IWebMessageInfo;
}

/** Compatibility builder for GenAI-style unified rich responses. */
export declare class AIRich {
    constructor(sock: { relayMessage: (jid: string, message: any, options?: any) => Promise<any> });
    addSection(section: Record<string, any>): this;
    addText(text: string): this;
    addTip(text: string): this;
    send(jid: string, options?: AIRichSendOptions): Promise<any>;
}
