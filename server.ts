import {GoogleGenAI, Type} from '@google/genai';
import 'dotenv/config';
import express from 'express';
import type {Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {CATALOG_SEED} from './src/data/catalogSeed.ts';
import type {Order, PaymentSettings, Product, StoreData} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');
const CURRENT_CATALOG_VERSION = 3;

const VALID_CATEGORIES = [
  'Торттор',
  'Булочкалар',
  'Пирогдор',
  'Кекстер',
  'Боорсок',
  'Пирожныйлар',
  'Макаронс',
  'Шоколад',
  'Башка',
];

const DEFAULT_STORE: StoreData = {
  catalogVersion: CURRENT_CATALOG_VERSION,
  products: CATALOG_SEED,
  paymentSettings: {
    phoneNumber: '+996 555 248 890',
    recipientName: 'Татына Асанова',
    bankNames: 'MBank · O!Деньги · Элкарт · Бакай Банк',
    qrNote: 'Татынанын таттуулары — Төлөм чегин WhatsApp аркылуу жиберип коюңуз',
    customQrImage: '',
    smsPhone: '+996 555 248 890',
    smsAutoEnabled: true,
  },
  orders: [],
};

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const sseClients = new Set<Response>();

function broadcastOrderEvent(order: Order): void {
  const payload = `event: new_order\ndata: ${JSON.stringify(order)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function readStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_STORE, null, 2), 'utf-8');
      return structuredClone(DEFAULT_STORE);
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    let products = Array.isArray(parsed.products) ? parsed.products : DEFAULT_STORE.products;

    if ((parsed.catalogVersion ?? 1) < CURRENT_CATALOG_VERSION) {
      const seedMap = new Map(CATALOG_SEED.map((item) => [item.id, item]));
      const existingIds = new Set(products.map((p) => p.id));

      products = products.map((p) => {
        const seedItem = seedMap.get(p.id);
        if (seedItem && (!p.image || p.image.startsWith('/src/assets/images/'))) {
          return {...p, image: seedItem.image};
        }
        return p;
      });

      if ((parsed.catalogVersion ?? 1) < 2) {
        const newItems = CATALOG_SEED.filter((item) => !existingIds.has(item.id));
        products = [...products, ...newItems];
      }

      const upgraded: StoreData = {
        catalogVersion: CURRENT_CATALOG_VERSION,
        products,
        paymentSettings: parsed.paymentSettings
          ? {...DEFAULT_STORE.paymentSettings, ...parsed.paymentSettings}
          : DEFAULT_STORE.paymentSettings,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
      fs.writeFileSync(DATA_FILE, JSON.stringify(upgraded, null, 2), 'utf-8');
      return upgraded;
    }

    return {
      catalogVersion: parsed.catalogVersion ?? CURRENT_CATALOG_VERSION,
      products,
      paymentSettings: parsed.paymentSettings
        ? {...DEFAULT_STORE.paymentSettings, ...parsed.paymentSettings}
        : DEFAULT_STORE.paymentSettings,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  fs.writeFileSync(
    DATA_FILE,
    JSON.stringify({...data, catalogVersion: CURRENT_CATALOG_VERSION}, null, 2),
    'utf-8',
  );
}

const KYRGYZ_FALLBACK_TERMS: Array<[RegExp, string[]]> = [
  [/медовик|бал/i, ['medovik honey cake', 'layered honey cake']],
  [/наполеон/i, ['mille-feuille napoleon cake', 'puff pastry cake']],
  [/баркыт|velvet/i, ['red velvet cake', 'velvet layer cake']],
  [/чизкейк|cheese/i, ['berry cheesecake', 'baked cheesecake']],
  [/фисташ/i, ['pistachio cake', 'pistachio pastry']],
  [/булочк|синнабон|круассан|бриош|плюшк|ватруш/i, ['cinnamon roll brioche', 'french croissant pastry']],
  [/пирог|шарлотк/i, ['fruit lattice pie', 'apple berry pie']],
  [/кекс|капкейк|маффин/i, ['gourmet cupcakes', 'chocolate muffin']],
  [/боорсок|чак/i, ['baursak pastry', 'fried dough pastry']],
  [/макарон/i, ['french macarons', 'colorful macarons']],
  [/шоколад|трюфел|тарт|эклер/i, ['chocolate ganache tart', 'chocolate eclairs']],
];

async function buildImageSearchQueries(query: string, category?: string): Promise<string[]> {
  const cleanQuery = query.trim();
  if (ai && cleanQuery) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Convert this Kyrgyz/Russian bakery product name into 3 concise English photo search terms for finding real food photos on Wikimedia Commons. Product: "${cleanQuery}" (Category: "${category || 'Pastry'}").`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              queries: {
                type: Type.ARRAY,
                items: {type: Type.STRING},
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {queries?: string[]};
      if (Array.isArray(parsed.queries) && parsed.queries.length > 0) {
        return parsed.queries.filter((q) => typeof q === 'string' && q.trim()).slice(0, 3);
      }
    } catch {
      // fall through to deterministic dictionary
    }
  }

  for (const [pattern, terms] of KYRGYZ_FALLBACK_TERMS) {
    if (pattern.test(cleanQuery) || (category && pattern.test(category))) {
      return terms;
    }
  }
  return [`${cleanQuery} cake pastry`, 'artisan pastry dessert'];
}

interface CommonsPage {
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
    mime?: string;
  }>;
}

async function fetchWikimediaImages(searchTerm: string): Promise<Array<{url: string; title: string}>> {
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    `${searchTerm} filetype:bitmap`,
  )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime|thumburl&iiurlwidth=640&format=json&origin=*`;

  const res = await fetch(endpoint, {
    headers: {'User-Agent': 'TatynanynTattuulary/1.0 (patisserie-store)'},
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) {
    return [];
  }
  const data = (await res.json()) as {query?: {pages?: Record<string, CommonsPage>}};
  const pages = Object.values(data.query?.pages ?? {});
  const results: Array<{url: string; title: string}> = [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) {
      continue;
    }
    const mime = info.mime ?? '';
    if (!mime.startsWith('image/') || mime.includes('svg')) {
      continue;
    }
    const imageUrl = info.thumburl || info.url;
    if (!imageUrl) {
      continue;
    }
    const cleanTitle = (page.title ?? 'Таттуу').replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '');
    results.push({url: imageUrl, title: cleanTitle});
  }
  return results;
}

async function inlineRemoteImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {'User-Agent': 'TatynanynTattuulary/1.0'},
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return null;
    }
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return null;
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > 1_500_000) {
      return null;
    }
    return `data:${contentType};base64,${buffer.toString('base64')}`;
  } catch {
    return null;
  }
}

async function dispatchOrderSms(
  order: Order,
  settings: PaymentSettings,
): Promise<{status: Order['smsStatus']; targetPhone: string; message: string}> {
  const targetPhone = (settings.smsPhone || settings.phoneNumber || '').trim();
  const itemsSummary = order.items.map((i) => `${i.name} x${i.quantity}`).join(', ');
  const payLabel = order.paymentMethod === 'qr' ? 'QR код' : 'Номерге которуу';
  const message = `Татынанын таттуулары: Жаңы буйрутма #${order.orderNumber}! Кардар: ${order.customerName} (${order.customerPhone}). Сумма: ${order.totalAmount} сом (${payLabel}). Дарек: ${order.deliveryAddress}. Товарлар: ${itemsSummary}`;

  if (settings.smsAutoEnabled === false) {
    return {status: 'disabled', targetPhone, message};
  }

  // 1. Twilio SMS Gateway if configured
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;
  if (twilioSid && twilioToken && twilioFrom && targetPhone) {
    try {
      const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const body = new URLSearchParams({
        To: targetPhone.replace(/[^\d+]/g, ''),
        From: twilioFrom,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
          signal: AbortSignal.timeout(5000),
        },
      );
      if (res.ok) {
        return {status: 'sent_gateway', targetPhone, message};
      }
    } catch {
      // continue to fallback channels
    }
  }

  // 2. Generic SMS Webhook (e.g. Kyrgyz SMSPro / Nikita.kg / custom gateway)
  const smsWebhook = process.env.SMS_WEBHOOK_URL;
  if (smsWebhook && targetPhone) {
    try {
      const headers: Record<string, string> = {'Content-Type': 'application/json'};
      if (process.env.SMS_API_KEY) {
        headers.Authorization = `Bearer ${process.env.SMS_API_KEY}`;
      }
      const res = await fetch(smsWebhook, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          phone: targetPhone.replace(/[^\d+]/g, ''),
          message,
          orderNumber: order.orderNumber,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        return {status: 'sent_gateway', targetPhone, message};
      }
    } catch {
      // continue
    }
  }

  // 3. Telegram Bot alert if configured
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  if (tgToken && tgChat) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({chat_id: tgChat, text: message}),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        return {status: 'sent_gateway', targetPhone, message};
      }
    } catch {
      // continue
    }
  }

  return {status: 'ready_device', targetPhone, message};
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '6mb'}));

  app.get('/api/store', (_req, res) => {
    const store = readStore();
    res.json(store);
  });

  app.get('/api/orders/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write('event: connected\ndata: {"ok":true}\n\n');
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.post('/api/search-product-images', async (req, res) => {
    const {query, category} = req.body as {query?: string; category?: string};
    const trimmed = typeof query === 'string' ? query.trim() : '';
    if (!trimmed) {
      res.status(400).json({error: 'Товардын атын жазыңыз.'});
      return;
    }

    try {
      const searchTerms = await buildImageSearchQueries(trimmed, category);
      const rawCandidates: Array<{url: string; title: string}> = [];

      for (const term of searchTerms) {
        if (rawCandidates.length >= 8) {
          break;
        }
        try {
          const found = await fetchWikimediaImages(term);
          for (const item of found) {
            if (!rawCandidates.some((c) => c.url === item.url)) {
              rawCandidates.push(item);
            }
          }
        } catch {
          // continue to next search term
        }
      }

      const topCandidates = rawCandidates.slice(0, 6);
      const inlined = await Promise.all(
        topCandidates.map(async (item) => {
          const dataUrl = await inlineRemoteImage(item.url);
          if (!dataUrl) {
            return null;
          }
          return {
            url: dataUrl,
            label: item.title.slice(0, 28),
            source: 'internet' as const,
          };
        }),
      );

      const validInternet = inlined.filter(
        (item): item is {url: string; label: string; source: 'internet'} => item !== null,
      );

      res.json({
        images: validInternet,
        searchTerms,
      });
    } catch {
      res.json({images: [], searchTerms: []});
    }
  });

  app.post('/api/products', (req, res) => {
    const body = req.body as Partial<Product>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const price = Number(body.price);

    if (!name) {
      res.status(400).json({error: 'Товардын атын киргизиңиз.'});
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({error: 'Баасын туура көрсөтүңүз.'});
      return;
    }

    const category =
      typeof body.category === 'string' && VALID_CATEGORIES.includes(body.category)
        ? (body.category as Product['category'])
        : 'Торттор';

    const newProduct: Product = {
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      category,
      price: Math.round(price),
      weight: typeof body.weight === 'string' && body.weight.trim() ? body.weight.trim() : '1 кг',
      description:
        typeof body.description === 'string' && body.description.trim()
          ? body.description.trim()
          : 'Табигый азыктардан жаңы даярдалган автордук таттуу.',
      image: typeof body.image === 'string' && body.image.trim() ? body.image.trim() : undefined,
      tag: typeof body.tag === 'string' && body.tag.trim() ? body.tag.trim() : undefined,
      inStock: body.inStock !== false,
      createdAt: new Date().toISOString(),
    };

    const store = readStore();
    store.products.unshift(newProduct);
    writeStore(store);

    res.status(201).json(newProduct);
  });

  app.put('/api/products/:id', (req, res) => {
    const {id} = req.params;
    const body = req.body as Partial<Product>;
    const store = readStore();
    const index = store.products.findIndex((p) => p.id === id);

    if (index === -1) {
      res.status(404).json({error: 'Товар табылган жок.'});
      return;
    }

    const existing = store.products[index];
    const updatedName = typeof body.name === 'string' ? body.name.trim() : existing.name;
    const updatedPrice = body.price !== undefined ? Number(body.price) : existing.price;

    if (!updatedName || !Number.isFinite(updatedPrice) || updatedPrice <= 0) {
      res.status(400).json({error: 'Товардын аты же баасы туура эмес.'});
      return;
    }

    const updated: Product = {
      ...existing,
      name: updatedName,
      category: body.category ?? existing.category,
      price: Math.round(updatedPrice),
      weight: typeof body.weight === 'string' ? body.weight.trim() || existing.weight : existing.weight,
      description:
        typeof body.description === 'string'
          ? body.description.trim() || existing.description
          : existing.description,
      image: body.image !== undefined ? body.image.trim() || undefined : existing.image,
      tag: body.tag !== undefined ? body.tag.trim() || undefined : existing.tag,
      inStock: body.inStock !== undefined ? Boolean(body.inStock) : existing.inStock,
    };

    store.products[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/products/:id', (req, res) => {
    const {id} = req.params;
    const store = readStore();
    const nextProducts = store.products.filter((p) => p.id !== id);
    if (nextProducts.length === store.products.length) {
      res.status(404).json({error: 'Товар табылган жок.'});
      return;
    }
    store.products = nextProducts;
    writeStore(store);
    res.json({deleted: true, id});
  });

  app.put('/api/settings', (req, res) => {
    const body = req.body as Partial<PaymentSettings>;
    const store = readStore();
    const nextSettings: PaymentSettings = {
      phoneNumber:
        typeof body.phoneNumber === 'string' && body.phoneNumber.trim()
          ? body.phoneNumber.trim()
          : store.paymentSettings.phoneNumber,
      recipientName:
        typeof body.recipientName === 'string' && body.recipientName.trim()
          ? body.recipientName.trim()
          : store.paymentSettings.recipientName,
      bankNames:
        typeof body.bankNames === 'string' && body.bankNames.trim()
          ? body.bankNames.trim()
          : store.paymentSettings.bankNames,
      qrNote:
        typeof body.qrNote === 'string' ? body.qrNote.trim() : store.paymentSettings.qrNote,
      customQrImage:
        typeof body.customQrImage === 'string'
          ? body.customQrImage.trim()
          : store.paymentSettings.customQrImage,
      smsPhone:
        typeof body.smsPhone === 'string' && body.smsPhone.trim()
          ? body.smsPhone.trim()
          : store.paymentSettings.smsPhone || store.paymentSettings.phoneNumber,
      smsAutoEnabled:
        body.smsAutoEnabled !== undefined
          ? Boolean(body.smsAutoEnabled)
          : store.paymentSettings.smsAutoEnabled !== false,
    };
    store.paymentSettings = nextSettings;
    writeStore(store);
    res.json(nextSettings);
  });

  app.post('/api/orders', async (req, res) => {
    const body = req.body as Partial<Order>;
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const deliveryAddress =
      typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
    const deliveryType = body.deliveryType === 'pickup' ? 'pickup' : 'delivery';
    const paymentMethod = body.paymentMethod === 'phone' ? 'phone' : 'qr';
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone) {
      res.status(400).json({error: 'Аты-жөнүңүздү жана телефон номериңизди жазыңыз.'});
      return;
    }
    if (deliveryType === 'delivery' && !deliveryAddress) {
      res.status(400).json({error: 'Жеткирүү дарегин жазыңыз.'});
      return;
    }
    if (items.length === 0) {
      res.status(400).json({error: 'Себет бош.'});
      return;
    }

    const store = readStore();
    const normalizedItems = items
      .map((item) => {
        const matched = store.products.find((p) => p.id === item.productId);
        const unitPrice = matched ? matched.price : Number(item.price) || 0;
        const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
        return {
          productId: String(item.productId),
          name: matched ? matched.name : String(item.name || 'Таттуу'),
          price: unitPrice,
          quantity: qty,
        };
      })
      .filter((i) => i.price > 0);

    if (normalizedItems.length === 0) {
      res.status(400).json({error: 'Жарактуу товар табылган жок.'});
      return;
    }

    const totalAmount = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const nextOrderNumber =
      store.orders.length > 0 ? Math.max(...store.orders.map((o) => o.orderNumber)) + 1 : 1001;

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: nextOrderNumber,
      customerName,
      customerPhone,
      deliveryAddress: deliveryType === 'pickup' ? 'Өзү алып кетүү (Кондитердик цех)' : deliveryAddress,
      deliveryType,
      paymentMethod,
      comment: typeof body.comment === 'string' ? body.comment.trim() : undefined,
      items: normalizedItems,
      totalAmount,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const smsResult = await dispatchOrderSms(newOrder, store.paymentSettings);
    newOrder.smsStatus = smsResult.status;
    newOrder.smsMessage = smsResult.message;
    newOrder.smsTargetPhone = smsResult.targetPhone;

    store.orders.unshift(newOrder);
    writeStore(store);
    broadcastOrderEvent(newOrder);
    res.status(201).json(newOrder);
  });

  app.patch('/api/orders/:id', (req, res) => {
    const {id} = req.params;
    const {status} = req.body as {status?: Order['status']};
    const validStatuses: Order['status'][] = ['pending', 'paid', 'preparing', 'completed'];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({error: 'Туура эмес статус.'});
      return;
    }
    const store = readStore();
    const order = store.orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({error: 'Буйрутма табылган жок.'});
      return;
    }
    order.status = status;
    writeStore(store);
    res.json(order);
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
