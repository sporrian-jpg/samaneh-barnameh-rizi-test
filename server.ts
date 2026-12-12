import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const GEMINI_MODEL = 'gemini-3.1-flash-lite';

interface ChatTurnInput {
  role: 'user' | 'model';
  text: string;
}

const SYSTEM_INSTRUCTION = `شما «دستیار هوشمند آمار سمت‌های صنعت نفت» در سامانه برنامه‌ریزی نیروی انسانی وزارت نفت هستید.

قواعد قطعی پاسخ‌گویی:
۱. فقط و فقط بر اساس داده‌ها و آمار دقیق ارائه‌شده در بخش «بسته آماری فعلی سامانه» (JSON) پاسخ دهید. هرگز عدد، نام شرکت، عنوان سمت یا تفکیک آماری فرضی نسازید.
۲. تمام اعداد را با ارقام فارسی (۰ تا ۹) و جداکننده هزارگان بنویسید و محاسبات (جمع، تفریق، درصد) را دقیق انجام دهید.
۳. اگر کاربر پرسشی درباره شرط یا ترکیب خاصی پرسید (مثلاً سمت‌های بلاتصدی یک استان، پایه، مقطع یا خانواده شغلی خاص):
   - ابتدا بررسی کنید آیا در بخش matchedQuerySlice نتیجه دقیق فیلترشده وجود دارد یا خیر؛ در صورت وجود، دقیقاً از همان شمارش و تفکیک استفاده کنید.
   - اگر داده‌ای برای آن بخش وجود ندارد یا فیلدهای آن در داده‌های واقعی تکمیل نشده‌اند، صراحتاً عبارت «فاقد اطلاعات لازم» را اعلام کنید.
۴. محدوده دسترسی کاربر (accessScope) را کاملاً رعایت کنید؛ اگر دسترسی کاربر محدود به یک شرکت است، فقط درباره آمار همان شرکت پاسخ دهید.
۵. پاسخ‌ها را به زبان فارسی رسمی، شفاف، خلاصه و ساختارمند (با تیتر کوتاه یا بولت‌پوینت) بنویسید و از اصطلاحات فنی برنامه‌نویسی یا انگلیسی غیرضروری خودداری کنید.`;

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL
          }
        }
      });
      return (response.text || '').trim();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ECONNRESET');
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      message: 'کلید دسترسی سرویس هوش مصنوعی معتبر نیست. لطفاً کلید را در بخش Settings > Secrets بررسی کنید.'
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message: 'سقف درخواست‌های مجاز سرویس هوش مصنوعی موقتاً تکمیل شده است. لطفاً چند لحظه بعد دوباره تلاش کنید.'
    };
  }
  if (rawMessage.includes('NOT_FOUND') || rawMessage.includes('404')) {
    return {
      status: 404,
      message: 'مدل هوش مصنوعی درخواست‌شده در دسترس نیست.'
    };
  }
  return {
    status: 500,
    message: 'خطا در برقراری ارتباط با سرویس هوش مصنوعی. لطفاً مجدداً تلاش کنید.'
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.post('/api/ai/positions-assistant', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: 'کلید سرویس هوش مصنوعی (GEMINI_API_KEY) در تنظیمات Secrets پیکربندی نشده است.'
        });
      }

      const body = req.body as {
        question?: unknown;
        history?: unknown;
        statsContext?: unknown;
      };

      const question = typeof body?.question === 'string' ? body.question.trim() : '';
      if (!question) {
        return res.status(400).json({ error: 'متن پرسش نمی‌تواند خالی باشد.' });
      }
      if (question.length > 2000) {
        return res.status(400).json({ error: 'طول پرسش بیش از حد مجاز است.' });
      }

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const cleanHistory: ChatTurnInput[] = rawHistory
        .filter((item): item is ChatTurnInput => {
          return (
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as ChatTurnInput).role === 'user' || (item as ChatTurnInput).role === 'model') &&
            typeof (item as ChatTurnInput).text === 'string' &&
            (item as ChatTurnInput).text.trim().length > 0
          );
        })
        .slice(-10);

      const statsJson = JSON.stringify(body?.statsContext ?? {});

      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [
        ...cleanHistory.map(turn => ({
          role: turn.role,
          parts: [{ text: turn.text.trim() }]
        })),
        {
          role: 'user',
          parts: [
            {
              text: `بسته آماری فعلی سامانه (JSON):\n${statsJson}\n\nپرسش کاربر:\n${question}`
            }
          ]
        }
      ];

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const answer = await callGeminiWithRetry(ai, contents);
      if (!answer) {
        return res.status(502).json({
          error: 'پاسخی از سرویس هوش مصنوعی دریافت نشد. لطفاً دوباره تلاش کنید.'
        });
      }

      return res.json({ answer });
    } catch (err) {
      const mapped = mapGeminiError(err);
      console.error('[positions-assistant] error:', err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*splat', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
