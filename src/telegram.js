import TelegramBot from 'node-telegram-bot-api';
import { chatWithBrain } from './brain.js';
import { readSettings } from './settings.js';

let bot;

export function startTelegramBridge() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.log('[Telegram] TELEGRAM_BOT_TOKEN missing. Telegram bridge disabled.');
    return;
  }

  bot = new TelegramBot(token, { polling: true });

  console.log('[Telegram] Bot started successfully.');

  bot.onText(/\/start/, async (msg) => {
    try {
      await bot.sendMessage(
        msg.chat.id,
        '🧠 Political Second Brain activ.\nTrimite o întrebare pentru analiză strategică, fact-check sau briefing politic.'
      );
    } catch (error) {
      console.error('[Telegram /start Error]', error);
    }
  });

  bot.on('message', async (msg) => {
    try {
      if (!msg.text) return;
      if (msg.text.startsWith('/start')) return;

      console.log('[Telegram] Incoming message:', msg.text);
      console.log('[Telegram] Chat ID:', msg.chat.id);

      const allowedChatId = process.env.TELEGRAM_ALLOWED_CHAT_ID;

      if (allowedChatId && msg.chat.id.toString() !== allowedChatId) {
        await bot.sendMessage(msg.chat.id, 'Acces neautorizat.');
        return;
      }

      await bot.sendChatAction(msg.chat.id, 'typing');

      const settings = await readSettings();

      const response = await chatWithBrain({
        mode: settings.defaultMode || 'strategist',
        message: msg.text
      });

      const output =
        response?.answer ||
        'Nu am putut genera un răspuns relevant momentan.';

      await bot.sendMessage(
        msg.chat.id,
        output.slice(0, 4000)
      );

    } catch (error) {
      console.error('[Telegram Processing Error]', error);

      try {
        await bot.sendMessage(
          msg.chat.id,
          '⚠️ Eroare internă la procesarea cererii.'
        );
      } catch {}
    }
  });

  bot.on('polling_error', (error) => {
    console.error('[Telegram Polling Error]', error);
  });
}