'use strict';

const { randomUUID } = require('crypto');

const makeSection = (primitive) => ({
    __typename: 'GenAIUnifiedResponseSection',
    view_model: {
        __typename: 'GenAISingleLayoutViewModel',
        primitive
    }
});

/**
 * Small AIRich compatibility builder for bots that use the common
 * addSection/addText/addTip/send interface.
 * Rich-response rendering is controlled by the WhatsApp client version.
 */
class AIRich {
    constructor(sock) {
        if (!sock || typeof sock.relayMessage !== 'function') {
            throw new TypeError('AIRich requires a Baileys socket with relayMessage()');
        }
        this.sock = sock;
        this.sections = [];
    }

    addSection(section) {
        if (!section || typeof section !== 'object') {
            throw new TypeError('AIRich.addSection() expects a section object');
        }
        this.sections.push(section);
        return this;
    }

    addText(text) {
        this.sections.push(makeSection({
            __typename: 'GenAIMarkdownTextUXPrimitive',
            text: String(text ?? '')
        }));
        return this;
    }

    addTip(text) {
        // Use the broadly supported markdown text primitive as a safe fallback
        // instead of relying on an undocumented, client-specific tip primitive.
        return this.addText('💡 ' + String(text ?? ''));
    }

    async send(jid, options = {}) {
        if (!jid || typeof jid !== 'string') {
            throw new TypeError('AIRich.send() requires a destination JID');
        }
        if (!this.sections.length) {
            throw new Error('AIRich response has no sections');
        }

        const contextInfo = {
            isForwarded: true,
            forwardOrigin: 4
        };
        const quoted = options?.quoted;
        if (quoted?.key && quoted?.message) {
            contextInfo.stanzaId = quoted.key.id;
            contextInfo.participant = quoted.key.participant || quoted.key.remoteJid;
            contextInfo.remoteJid = quoted.key.remoteJid;
            contextInfo.quotedMessage = quoted.message;
        }

        const response = {
            __typename: 'GenAIUnifiedResponse',
            response_id: randomUUID(),
            sections: this.sections
        };
        const message = {
            botForwardedMessage: {
                message: {
                    richResponseMessage: {
                        messageType: 1,
                        unifiedResponse: {
                            data: Buffer.from(JSON.stringify(response), 'utf8').toString('base64')
                        },
                        contextInfo
                    }
                }
            }
        };

        return this.sock.relayMessage(jid, message, {});
    }
}

module.exports = { AIRich };
