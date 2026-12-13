import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { neon } from '@neondatabase/serverless';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
const isProduction = process.env.NODE_ENV === 'production';
const cookieName = 'kibash_admin_session';

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getSql() {
  if (!sql) throw httpError(503, 'Database is not configured. Set DATABASE_URL on Render.');
  return sql;
}

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

function createSession(email) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw httpError(503, 'Admin login is not configured.');
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(JSON.stringify({ sub: email, role: 'admin', iat: now, exp: now + 60 * 60 * 24 * 7 }));
  const unsigned = `${header}.${payload}`;
  const signature = crypto.createHmac('sha256', secret).update(unsigned).digest('base64url');
  return `${unsigned}.${signature}`;
}

function sessionEmail(token) {
  try {
    const secret = process.env.SESSION_SECRET;
    if (!secret || !token) return null;
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) return null;
    const expected = crypto.createHmac('sha256', secret).update(`${header}.${payload}`).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (claims.role !== 'admin' || claims.exp <= Date.now() / 1000) return null;
    return claims.sub;
  } catch {
    return null;
  }
}

function adminOnly(req, _res, next) {
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map((part) => {
    const index = part.indexOf('=');
    return index < 0 ? ['', ''] : [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }));
  const email = sessionEmail(cookies[cookieName]);
  if (!email) return next(httpError(401, 'Admin sign-in required.'));
  req.adminEmail = email;
  next();
}

const loginAttempts = new Map();
function verifyAdminPassword(password) {
  const stored = process.env.ADMIN_PASSWORD || '';
  const expected = crypto.createHash('sha256').update(stored).digest();
  const actual = crypto.createHash('sha256').update(password).digest();
  return crypto.timingSafeEqual(actual, expected);
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/auth/session', (req, res) => {
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map((part) => {
    const index = part.indexOf('=');
    return index < 0 ? ['', ''] : [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }));
  const email = sessionEmail(cookies[cookieName]);
  res.json({ user: email ? { id: email, email } : null, isAdmin: Boolean(email) });
});

app.post('/api/auth/login', (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const now = Date.now();
    const prior = loginAttempts.get(req.ip) || { count: 0, started: now };
    if (now - prior.started > 15 * 60 * 1000) { prior.count = 0; prior.started = now; }
    prior.count += 1;
    loginAttempts.set(req.ip, prior);
    if (prior.count > 12) throw httpError(429, 'Too many login attempts. Try again in 15 minutes.');

    const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (password.length < 12 || !adminEmail || email !== adminEmail || !verifyAdminPassword(password)) {
      throw httpError(401, 'Invalid email or password.');
    }
    prior.count = 0;
    res.cookie(cookieName, createSession(adminEmail), {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ user: { id: adminEmail, email: adminEmail }, isAdmin: true });
  } catch (error) { next(error); }
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(cookieName, { httpOnly: true, secure: isProduction, sameSite: 'strict', path: '/' });
  res.json({ ok: true });
});

app.get('/api/products', async (_req, res, next) => {
  try {
    const rows = await getSql()`SELECT * FROM products WHERE is_active = TRUE ORDER BY name ASC`;
    res.json({ products: rows });
  } catch (error) { next(error); }
});

app.post('/api/orders', async (req, res, next) => {
  try {
    const db = getSql();
    const { customerName, phoneNumber, email, addressText, paymentMethod, notes, items, deliveryOption } = req.body || {};
    if (!String(customerName || '').trim() || !String(phoneNumber || '').trim() || !Array.isArray(items) || items.length === 0) {
      throw httpError(400, 'Name, phone number, and at least one item are required.');
    }
    if (!['MPESA', 'PAYSTACK_CARD', 'COD'].includes(paymentMethod)) throw httpError(400, 'Unsupported payment method.');
    if (!['delivery', 'pickup'].includes(deliveryOption)) throw httpError(400, 'Choose delivery or pickup.');
    if (!/^(?:\+254|0)[17]\d{8}$/.test(String(phoneNumber).replace(/\s/g, ''))) throw httpError(400, 'Enter a valid Kenyan phone number.');
    if (paymentMethod === 'PAYSTACK_CARD' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''))) throw httpError(400, 'A valid email is required for card payment.');
    if (deliveryOption === 'delivery' && !String(addressText || '').trim()) throw httpError(400, 'Delivery address is required.');

    let itemsTotal = 0;
    const normalizedItems = [];
    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw httpError(400, 'Invalid item quantity.');
      const [product] = await db`SELECT id, name, size, price, stock, is_active FROM products WHERE id = ${String(item.productId)} LIMIT 1`;
      if (!product || !product.is_active) throw httpError(400, 'An item in your cart is unavailable. Refresh the page and try again.');
      if (product.stock < quantity) throw httpError(409, `${product.name} does not have enough stock.`);
      itemsTotal += product.price * quantity;
      normalizedItems.push({ ...product, quantity });
    }
    const total = itemsTotal + (deliveryOption === 'delivery' ? 100 : 0);
    const reference = `KIBANDA-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const [order] = await db`
      INSERT INTO orders (order_reference, customer_name, phone_number, email, address_text, total_amount, payment_method, payment_status, order_status, notes)
      VALUES (${reference}, ${String(customerName).trim()}, ${String(phoneNumber).trim()}, ${email || null}, ${String(addressText || '')}, ${total}, ${paymentMethod}, 'PENDING', 'NEW', ${notes || null})
      RETURNING *`;

    for (const item of normalizedItems) {
      await db`INSERT INTO order_items (order_id, product_id, product_name, product_size, quantity, unit_price, total_price)
        VALUES (${order.id}, ${item.id}, ${item.name}, ${item.size}, ${item.quantity}, ${item.price}, ${item.price * item.quantity})`;
    }
    res.status(201).json({ order });
  } catch (error) { next(error); }
});

app.get('/api/orders/status/:id', async (req, res, next) => {
  try {
    const [order] = await getSql()`SELECT payment_status, order_status FROM orders WHERE id = ${req.params.id}`;
    if (!order) throw httpError(404, 'Order not found.');
    res.json({ paymentStatus: order.payment_status, orderStatus: order.order_status });
  } catch (error) { next(error); }
});

app.post('/api/orders/:id/cancel-payment', async (req, res, next) => {
  try {
    const db = getSql();
    const [order] = await db`SELECT id, payment_status FROM orders WHERE id = ${req.params.id}`;
    if (!order) throw httpError(404, 'Order not found.');
    if (order.payment_status === 'PAID') throw httpError(409, 'This order is already paid.');
    await db`UPDATE orders SET payment_status = 'FAILED', updated_at = NOW() WHERE id = ${order.id}`;
    await db`UPDATE payments SET status = 'FAILED', updated_at = NOW() WHERE order_id = ${order.id} AND status IN ('PENDING', 'QUEUED')`;
    res.json({ success: true });
  } catch (error) { next(error); }
});

app.post('/api/orders/track', async (req, res, next) => {
  try {
    const db = getSql();
    const reference = String(req.body?.reference || '').trim();
    const phone = String(req.body?.phone || '').trim().replace(/\s/g, '');
    if (!reference && phone.length < 9) throw httpError(400, 'Enter an order number or full phone number.');
    const rows = reference
      ? await db`SELECT id, order_reference, customer_name, phone_number, address_text, total_amount, payment_method, payment_status, order_status, created_at FROM orders WHERE order_reference ILIKE ${`%${reference}%`} ORDER BY created_at DESC LIMIT 10`
      : await db`SELECT id, order_reference, customer_name, phone_number, address_text, total_amount, payment_method, payment_status, order_status, created_at FROM orders WHERE regexp_replace(phone_number, '\\s', '', 'g') = ${phone} ORDER BY created_at DESC LIMIT 10`;
    const orders = [];
    for (const order of rows) {
      const orderItems = await db`SELECT id, product_name, product_size, quantity, unit_price, total_price FROM order_items WHERE order_id = ${order.id}`;
      orders.push({ ...order, order_items: orderItems });
    }
    res.json({ orders });
  } catch (error) { next(error); }
});

app.post('/api/payments/mpesa/initiate', async (req, res, next) => {
  try {
    const db = getSql();
    const token = process.env.PAYHERO_AUTH_TOKEN;
    if (!token) throw httpError(503, 'M-PESA payments are not configured.');
    const { orderId, phoneNumber, customerName } = req.body || {};
    const [order] = await db`SELECT * FROM orders WHERE id = ${String(orderId || '')}`;
    if (!order || order.payment_method !== 'MPESA') throw httpError(404, 'M-PESA order not found.');
    let phone = String(phoneNumber || '').replace(/\s/g, '');
    if (phone.startsWith('0')) phone = `254${phone.slice(1)}`;
    else if (phone.startsWith('+254')) phone = phone.slice(1);
    else if (!phone.startsWith('254')) phone = `254${phone}`;
    const response = await fetch('https://backend.payhero.co.ke/api/v2/payments', {
      method: 'POST',
      headers: { Authorization: `Basic ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: order.total_amount, phone_number: phone, channel_id: Number(process.env.PAYHERO_CHANNEL_ID || 5336), provider: 'm-pesa', external_reference: order.order_reference, customer_name: customerName, callback_url: `${process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL}/api/payments/mpesa/callback` }),
    });
    const data = await response.json();
    if (!response.ok) throw httpError(502, 'M-PESA payment could not be started.');
    const checkoutId = data.CheckoutRequestID || data.checkout_request_id || null;
    await db`INSERT INTO payments (order_id, provider, amount, phone_number, checkout_request_id, external_reference, status)
      VALUES (${order.id}, 'PayHero', ${order.total_amount}, ${phone}, ${checkoutId}, ${order.order_reference}, 'QUEUED')`;
    await db`UPDATE orders SET payment_status = 'QUEUED', updated_at = NOW() WHERE id = ${order.id}`;
    res.json({ success: true, checkoutRequestId: checkoutId });
  } catch (error) { next(error); }
});

app.post('/api/payments/mpesa/callback', async (req, res, next) => {
  try {
    const db = getSql();
    const callback = req.body || {};
    const reference = callback.ExternalReference || callback.external_reference;
    if (!reference) throw httpError(400, 'Missing order reference.');
    const paid = (callback.ResultCode ?? callback.result_code) === 0;
    const status = paid ? 'PAID' : 'FAILED';
    const [order] = await db`SELECT id FROM orders WHERE order_reference = ${reference}`;
    if (!order) throw httpError(404, 'Order not found.');
    const receipt = callback.MpesaReceiptNumber || callback.mpesa_receipt_number || null;
    await db`UPDATE payments SET status = ${status}, mpesa_receipt = ${receipt}, raw_callback_payload = ${JSON.stringify(callback)}::jsonb, paid_at = ${paid ? new Date().toISOString() : null}, updated_at = NOW() WHERE order_id = ${order.id} AND provider = 'PayHero'`;
    await db`UPDATE orders SET payment_status = ${status}, order_status = ${paid ? 'PROCESSING' : 'NEW'}, updated_at = NOW() WHERE id = ${order.id}`;
    res.json({ success: true, status });
  } catch (error) { next(error); }
});

app.post('/api/payments/paystack/initiate', async (req, res, next) => {
  try {
    const db = getSql();
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw httpError(503, 'Card payments are not configured.');
    const [order] = await db`SELECT * FROM orders WHERE id = ${String(req.body?.orderId || '')}`;
    if (!order || order.payment_method !== 'PAYSTACK_CARD' || order.payment_status === 'PAID') throw httpError(404, 'Card payment order not found.');
    const reference = `KIBANDA-${crypto.randomUUID()}`;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: order.email, amount: order.total_amount * 100, currency: 'KES', reference, channels: ['card'], callback_url: `${process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL}/checkout`, metadata: { order_id: order.id, order_reference: order.order_reference } }),
    });
    const result = await response.json();
    if (!response.ok || !result.status || !result.data?.authorization_url) throw httpError(502, 'Paystack could not start card checkout.');
    await db`INSERT INTO payments (order_id, provider, amount, phone_number, checkout_request_id, external_reference, status)
      VALUES (${order.id}, 'Paystack', ${order.total_amount}, ${order.phone_number}, ${reference}, ${order.order_reference}, 'QUEUED')`;
    await db`UPDATE orders SET payment_status = 'QUEUED', updated_at = NOW() WHERE id = ${order.id}`;
    res.json({ success: true, authorizationUrl: result.data.authorization_url });
  } catch (error) { next(error); }
});

app.post('/api/payments/paystack/verify', async (req, res, next) => {
  try {
    const db = getSql();
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw httpError(503, 'Card payments are not configured.');
    const reference = String(req.body?.reference || '');
    const [payment] = await db`SELECT * FROM payments WHERE provider = 'Paystack' AND checkout_request_id = ${reference}`;
    if (!payment) throw httpError(404, 'Payment reference not found.');
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret}` } });
    const result = await response.json();
    if (!response.ok || !result.status || !result.data) throw httpError(502, 'Payment could not be verified yet.');
    const tx = result.data;
    const [order] = await db`SELECT order_reference FROM orders WHERE id = ${payment.order_id}`;
    const paid = tx.status === 'success' && tx.channel === 'card' && tx.reference === reference && tx.currency === 'KES'
      && tx.amount === payment.amount * 100 && tx.metadata?.order_id === payment.order_id
      && tx.metadata?.order_reference === order?.order_reference && order?.order_reference === payment.external_reference;
    if (!paid) {
      if (['failed', 'abandoned'].includes(tx.status)) {
        await db`UPDATE payments SET status = 'FAILED', raw_callback_payload = ${JSON.stringify(tx)}::jsonb, updated_at = NOW() WHERE id = ${payment.id}`;
        await db`UPDATE orders SET payment_status = 'FAILED', updated_at = NOW() WHERE id = ${payment.order_id} AND payment_status <> 'PAID'`;
      }
      throw httpError(402, 'Paystack has not confirmed a successful card payment.');
    }
    await db`UPDATE payments SET status = 'PAID', raw_callback_payload = ${JSON.stringify(tx)}::jsonb, paid_at = NOW(), updated_at = NOW() WHERE id = ${payment.id}`;
    await db`UPDATE orders SET payment_status = 'PAID', order_status = 'PROCESSING', updated_at = NOW() WHERE id = ${payment.order_id}`;
    res.json({ success: true, orderReference: order.order_reference });
  } catch (error) { next(error); }
});

app.get('/api/admin/orders', adminOnly, async (_req, res, next) => {
  try {
    const db = getSql();
    const orders = await db`SELECT o.*, COALESCE(json_agg(DISTINCT jsonb_build_object('id', i.id, 'product_name', i.product_name, 'product_size', i.product_size, 'quantity', i.quantity, 'unit_price', i.unit_price, 'total_price', i.total_price)) FILTER (WHERE i.id IS NOT NULL), '[]') AS order_items, COALESCE(json_agg(DISTINCT jsonb_build_object('id', p.id, 'mpesa_receipt', p.mpesa_receipt, 'paid_at', p.paid_at, 'provider', p.provider)) FILTER (WHERE p.id IS NOT NULL), '[]') AS payments FROM orders o LEFT JOIN order_items i ON i.order_id = o.id LEFT JOIN payments p ON p.order_id = o.id GROUP BY o.id ORDER BY o.created_at DESC`;
    res.json({ orders });
  } catch (error) { next(error); }
});

app.patch('/api/admin/orders/:id/status', adminOnly, async (req, res, next) => {
  try {
    const status = req.body?.orderStatus;
    if (!['NEW', 'PROCESSING', 'DELIVERED', 'CANCELLED'].includes(status)) throw httpError(400, 'Invalid order status.');
    await getSql()`UPDATE orders SET order_status = ${status}, updated_at = NOW() WHERE id = ${req.params.id}`;
    res.json({ success: true });
  } catch (error) { next(error); }
});

app.get('/api/admin/products', adminOnly, async (_req, res, next) => {
  try { res.json({ products: await getSql()`SELECT * FROM products ORDER BY name ASC` }); }
  catch (error) { next(error); }
});

app.patch('/api/admin/products/:id', adminOnly, async (req, res, next) => {
  try {
    const db = getSql();
    const { name, stock, price, original_price: originalPrice } = req.body || {};
    const [product] = await db`UPDATE products SET name = COALESCE(${name ?? null}, name), stock = COALESCE(${stock ?? null}, stock), price = COALESCE(${price ?? null}, price), original_price = CASE WHEN ${originalPrice !== undefined} THEN ${originalPrice ?? null} ELSE original_price END, updated_at = NOW() WHERE id = ${req.params.id} RETURNING *`;
    if (!product) throw httpError(404, 'Product not found.');
    res.json({ product });
  } catch (error) { next(error); }
});

app.put('/api/admin/products/import', adminOnly, async (req, res, next) => {
  try {
    const db = getSql();
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length > 2000) throw httpError(400, 'Invalid product import.');
    const queries = [db`DELETE FROM products`];
    items.forEach((item, index) => {
      const random = (seed) => { const value = Math.sin(seed) * 10000; return value - Math.floor(value); };
      const isDeal = random(index + 42) < 0.08 && Number(item.stock) > 0;
      const discount = isDeal ? Math.floor(random(index + 100) * 15) + 10 : 0;
      const originalPrice = isDeal ? Math.round(Number(item.price) / (1 - discount / 100)) : null;
      queries.push(db`INSERT INTO products (id, name, category, size, price, original_price, discount_percentage, is_last_minute_deal, stock, is_active) VALUES (${`product-${index + 1}`}, ${item.name}, ${item.category}, ${item.size}, ${Number(item.price)}, ${originalPrice}, ${discount}, ${isDeal}, ${Math.max(0, Number(item.stock))}, TRUE)`);
    });
    await db.transaction(queries);
    res.json({ success: true, count: items.length });
  } catch (error) { next(error); }
});

app.get('/api/admin/sales', adminOnly, async (req, res, next) => {
  try {
    const db = getSql();
    const start = new Date(String(req.query.start || ''));
    const end = new Date(String(req.query.end || ''));
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) throw httpError(400, 'Valid start and end dates are required.');
    const items = await db`SELECT i.product_name, i.product_size, i.quantity, i.total_price FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.payment_status = 'PAID' AND o.created_at >= ${start.toISOString()} AND o.created_at <= ${end.toISOString()}`;
    const byItem = new Map();
    let totalRevenue = 0;
    items.forEach((row) => {
      const key = `${row.product_name}-${row.product_size || 'N/A'}`;
      const value = byItem.get(key) || { productName: row.product_name, productSize: row.product_size, totalQuantity: 0, totalRevenue: 0 };
      value.totalQuantity += Number(row.quantity);
      value.totalRevenue += Number(row.total_price);
      byItem.set(key, value);
    });
    const [summary] = await db`SELECT COUNT(*)::int AS count, COALESCE(SUM(total_amount), 0)::int AS revenue FROM orders WHERE payment_status = 'PAID' AND created_at >= ${start.toISOString()} AND created_at <= ${end.toISOString()}`;
    totalRevenue = summary.revenue;
    res.json({ data: { totalSales: summary.count, totalRevenue, itemsSold: [...byItem.values()].sort((a, b) => b.totalQuantity - a.totalQuantity) } });
  } catch (error) { next(error); }
});

app.post('/api/internal/expire-pending', async (req, res, next) => {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) throw httpError(401, 'Unauthorized.');
    const expired = await getSql()`WITH stale AS (UPDATE payments SET status = 'FAILED', updated_at = NOW() WHERE status IN ('PENDING','QUEUED') AND created_at < NOW() - INTERVAL '5 minutes' RETURNING order_id) UPDATE orders SET payment_status = 'FAILED', updated_at = NOW() WHERE id IN (SELECT order_id FROM stale) AND payment_status IN ('PENDING','QUEUED') RETURNING id`;
    res.json({ expired: expired.length });
  } catch (error) { next(error); }
});

app.use('/api', (_req, _res, next) => next(httpError(404, 'API route not found.')));

const distPath = path.resolve(here, '../dist');
app.use(express.static(distPath));
app.use((_req, res, next) => {
  res.sendFile(path.join(distPath, 'index.html'), (error) => error && next(error));
});

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Internal server error.' : error.message });
});

app.listen(port, () => console.log(`Kibanda Liquor Store listening on ${port}`));

if (sql) {
  setInterval(async () => {
    try {
      await sql`WITH stale AS (UPDATE payments SET status = 'FAILED', updated_at = NOW() WHERE status IN ('PENDING','QUEUED') AND created_at < NOW() - INTERVAL '5 minutes' RETURNING order_id) UPDATE orders SET payment_status = 'FAILED', updated_at = NOW() WHERE id IN (SELECT order_id FROM stale) AND payment_status IN ('PENDING','QUEUED')`;
    } catch (error) { console.error('Could not expire stale payments:', error); }
  }, 60_000).unref();
}
