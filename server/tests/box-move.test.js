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
