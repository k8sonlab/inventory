import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const directory = await mkdtemp(path.join(os.tmpdir(), 'inventory-move-'));
process.env.DB_TYPE = 'sqlite';
process.env.DB_FILE = path.join(directory, 'inventory.db');

const { initializeDatabase, closeDatabase } = await import('../db.js');
const { runMigrations } = await import('../migrations/run.js');
const { Shelf, Box, Item } = await import('../models/index.js');

before(async () => {
  await initializeDatabase();
  await runMigrations();
});

after(async () => {
  await closeDatabase();
  await rm(directory, { recursive: true });
});

test('moving a box renumbers it on the target shelf and items follow', async () => {
  const a = await Shelf.create('MA', 'Garage');
  const b = await Shelf.create('MB', 'Shed');
  const box = await Box.create(a.id);
  await Box.create(b.id);
  const item = await Item.create({ name: 'M3 bolt', item_type: 'screw', category_id: null, box_id: box.id, quantity: 4 });

  const moved = await Box.move(box.id, b.id);
  assert.equal(moved.shelf_id, b.id);
  assert.equal(moved.storage_id, 'MB-B02');
  assert.equal(moved.box_name, 'MB-B02');
  assert.equal(moved.location, 'Shed');

  const after = await Item.getById(item.id);
  assert.equal(after.storage_id, 'MB-B02');
  assert.equal(after.location, 'Shed');
  assert.equal(await Box.move('missing', b.id), null);
});

test('new boxes use the lowest free number on the shelf', async () => {
  const shelf = await Shelf.create('GAP', 'Attic');
  const b1 = await Box.create(shelf.id);
  const b2 = await Box.create(shelf.id);
  const b3 = await Box.create(shelf.id);
  assert.deepEqual([b1, b2, b3].map((b) => b.storage_id), ['GAP-B01', 'GAP-B02', 'GAP-B03']);

  // B01 and B03 exist -> B02 is reused
  await Box.delete(b2.id);
  assert.equal((await Box.create(shelf.id)).storage_id, 'GAP-B02');

  // B01..B03 exist -> B04
  assert.equal((await Box.create(shelf.id)).storage_id, 'GAP-B04');

  // A moved box also takes the lowest free number on its new shelf
  const other = await Shelf.create('GAP2', 'Cellar');
  const x = await Box.create(other.id);
  await Box.create(other.id);
  await Box.delete(x.id);
  const moved = await Box.move(b1.id, other.id);
  assert.equal(moved.storage_id, 'GAP2-B01');
  // ...and leaves its old number free for the next box on the first shelf
  assert.equal((await Box.create(shelf.id)).storage_id, 'GAP-B01');
});

test('boxes report how many items they hold', async () => {
  const shelf = await Shelf.create('CNT', 'Desk');
  const full = await Box.create(shelf.id);
  const empty = await Box.create(shelf.id);
  await Item.create({ name: 'Washer', item_type: 'other', category_id: null, box_id: full.id, quantity: 1 });
  await Item.create({ name: 'Nut', item_type: 'other', category_id: null, box_id: full.id, quantity: 1 });

  const boxes = await Box.getByShelfId(shelf.id);
  const counts = Object.fromEntries(boxes.map((b) => [b.storage_id, Number(b.item_count)]));
  assert.deepEqual(counts, { [full.storage_id]: 2, [empty.storage_id]: 0 });
  assert.equal(Number((await Box.getAll()).find((b) => b.id === full.id).item_count), 2);
});
