import { buildRichMessageContent } from '../Utils/rich.js';
import { generateMessageIDV2 } from '../Utils/generics.js';
export class AIPlugin {
    provider;
    constructor(provider) {
        this.provider = provider;
    }
    chat(messages, options) {
        return this.provider.generate(messages, options);
    }
    async sendAIResponse(sock, jid, messages, options) {
        try {
            const response = await this.provider.generate(messages, {
                system: options?.system,
                temperature: options?.temperature
            });
            if (options?.smart) {
                try {
                    await sock.relayMessage(jid, buildRichMessageContent(response, sock.user?.id), {
                        messageId: generateMessageIDV2(sock.user?.id)
                    });
                    return;
                }
                catch {
                }
            }
            await sock.sendMessage(jid, { text: response });
        }
        catch (error) {
            options?.onError?.(error);
            await sock.sendMessage(jid, { text: options?.errorText ?? 'The AI is unavailable right now. Please try again later.' });
        }
    }
}
