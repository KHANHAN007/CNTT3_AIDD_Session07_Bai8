import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const original = JSON.parse(readFileSync('evidence/before.json', 'utf8'));
function check(path, expected, label) {
  const db = new DatabaseSync(path, {readOnly: true});
  const query = sql => db.prepare(sql).all().map(row => ({...row}));
  assert.deepEqual(query('SELECT * FROM rooms ORDER BY id'), expected.rooms);
  assert.equal(query('PRAGMA table_info(bookings)').filter(c => c.name === 'equipment').length, 1);
  const rows = query('SELECT * FROM bookings ORDER BY id');
  assert.deepEqual(rows, expected.bookings.map(row => ({...row, equipment: '[]'})));
  db.close();
  console.log('ĐẠT |', label, '| 3 phòng, 3 lịch, 1 cột equipment, giá trị [] và mọi trường cũ giữ nguyên');
}

if (process.argv.includes('--local')) check('server/data.db', original, 'Dữ liệu bản sao');
for (const legacy of [false, true]) {
  const dir = mkdtempSync(join(tmpdir(), 'equipment-data-'));
  try {
    const path = join(dir, 'data.db');
    const expected = structuredClone(original);
    if (legacy) {
      const db = new DatabaseSync(path);
      db.exec('CREATE TABLE rooms(id INTEGER PRIMARY KEY, name TEXT, capacity INTEGER); CREATE TABLE bookings(id INTEGER PRIMARY KEY, room_id INTEGER, owner TEXT, title TEXT, date TEXT, start_time TEXT, end_time TEXT, cancelled_at TEXT)');
      expected.bookings[1].cancelled_at = '2026-12-14T11:00:00.000Z';
      for (const [table, rows] of Object.entries(expected)) {
        for (const row of rows) {
          const keys = Object.keys(row);
          db.prepare('INSERT INTO ' + table + ' (' + keys + ') VALUES (' + keys.map(() => '?') + ')').run(...Object.values(row));
        }
      }
      db.close();
    }
    copyFileSync('server/db.js', join(dir, 'db.mjs'));
    for (let i = 1; i <= 2; i++) {
      execFileSync(process.execPath, ['db.mjs'], {cwd: dir});
      check(path, expected, (legacy ? 'Có lịch đã hủy' : 'Tạo mới') + ' lần ' + i);
    }
  } finally {
    rmSync(dir, {recursive: true});
  }
}
