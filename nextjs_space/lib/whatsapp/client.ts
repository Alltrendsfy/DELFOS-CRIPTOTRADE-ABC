
/**
 * WhatsApp Business API Client
 * 
 * Nota: Este é um cliente simplificado que requer configuração
 * com uma API oficial do WhatsApp Business (Meta) ou serviço como Twilio
 */

interface WhatsAppConfig {
  apiUrl: string;
  accessToken: string;
  phoneNumberId: string;
}

interface SendMessageParams {
  to: string;
  message: string;
  type?: 'text' | 'template';
  templateName?: string;
  templateParams?: Record<string, any>;
}

export class WhatsAppClient {
  private config: WhatsAppConfig;

  constructor() {
    // Configuração a partir de variáveis de ambiente
    this.config = {
      apiUrl: process.env.WHATSAPP_API_URL || '',
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    };
  }

  async sendMessage(params: SendMessageParams): Promise<{ success: boolean; messageId?: string; error?: string }> {
    // Verificar se WhatsApp está configurado
    if (!this.config.accessToken || !this.config.phoneNumberId) {
      console.log('[WhatsApp] Não configurado - simulando envio:', params);
      return {
        success: true,
        messageId: `sim_${Date.now()}`,
      };
    }

    try {
      const payload: any = {
        messaging_product: 'whatsapp',
        to: params.to,
      };

      if (params.type === 'template' && params.templateName) {
        payload.type = 'template';
        payload.template = {
          name: params.templateName,
          language: { code: 'pt_BR' },
          components: params.templateParams ? [
            {
              type: 'body',
              parameters: Object.values(params.templateParams).map(value => ({
                type: 'text',
                text: value,
              })),
            },
          ] : [],
        };
      } else {
        payload.type = 'text';
        payload.text = { body: params.message };
      }

      const response = await fetch(
        `${this.config.apiUrl}/${this.config.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.config.accessToken}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to send message');
      }

      return {
        success: true,
        messageId: data.messages?.[0]?.id,
      };
    } catch (error: any) {
      console.error('[WhatsApp] Error sending message:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async sendDailyReport(
    phoneNumber: string,
    reportSummary: string,
    reportUrl?: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const message = `📊 *DELFOS - Relatório Diário*\n\n${reportSummary}\n\n${
      reportUrl ? `Ver relatório completo: ${reportUrl}` : ''
    }`;

    return this.sendMessage({
      to: phoneNumber,
      message,
      type: 'text',
    });
  }

  async sendAlert(
    phoneNumber: string,
    alertTitle: string,
    alertMessage: string,
    severity: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const emoji = severity === 'critical' ? '🚨' : severity === 'warning' ? '⚠️' : 'ℹ️';
    const message = `${emoji} *DELFOS - Alerta*\n\n*${alertTitle}*\n\n${alertMessage}`;

    return this.sendMessage({
      to: phoneNumber,
      message,
      type: 'text',
    });
  }
}

// Singleton instance
export const whatsappClient = new WhatsAppClient();
