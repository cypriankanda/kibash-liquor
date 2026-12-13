import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

const here = path.dirname(fileURLToPath(import.meta.url));
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL before running database setup.');
const sql = neon(connectionString);

const schema = await fs.readFile(path.join(here, 'schema.sql'), 'utf8');
for (const statement of schema.split(';').map((part) => part.trim()).filter(Boolean)) {
  await sql.query(statement, []);
}

const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM products`;
if (count === 0) {
  const inventory = JSON.parse(await fs.readFile(path.join(here, 'inventory.json'), 'utf8'));
  const seededRandom = (seed) => { const value = Math.sin(seed) * 10000; return value - Math.floor(value); };
  const inserts = inventory.map((item, index) => {
    const isDeal = seededRandom(index + 42) < 0.08 && item.stock > 0;
    const discount = isDeal ? Math.floor(seededRandom(index + 100) * 15) + 10 : 0;
    const originalPrice = isDeal ? Math.round(item.price / (1 - discount / 100)) : null;
    return sql`
      INSERT INTO products (id, name, category, size, price, original_price, discount_percentage, is_last_minute_deal, stock, is_active)
      VALUES (${`product-${index + 1}`}, ${item.name}, ${item.category}, ${item.size}, ${item.price}, ${originalPrice}, ${discount}, ${isDeal}, ${item.stock}, TRUE)
    `;
  });
  for (let offset = 0; offset < inserts.length; offset += 50) {
    await sql.transaction(inserts.slice(offset, offset + 50));
  }
  console.log(`Seeded ${inventory.length} products.`);
} else {
  console.log(`Kept existing ${count} Neon products.`);
}
console.log('Neon schema is ready.');
