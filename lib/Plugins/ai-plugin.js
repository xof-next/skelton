export class AIPlugin {
    constructor(provider) {
        this.provider = provider;
    }

    async chat(prompt, options) {
        return this.provider.generate(prompt, options);
    }

    async sendAIResponse(sock, jid, message, options) {
        try {
            const response = await this.provider.generate(message);
            if (options?.smart) {
                try {
                    await sock.sendMessage(jid, {
                        text: response,
                        rich: true
                    });
                    return;
                } catch {}
            }
            await sock.sendMessage(jid, {
                text: response
            });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            await sock.sendMessage(jid, {
                text: 'AI error: ' + errorMessage
            });
        }
    }
}
