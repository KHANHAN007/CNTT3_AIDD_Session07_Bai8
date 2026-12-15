import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';

export async function checkApi(cwd, output) {
  const db = new DatabaseSync(cwd + '/server/data.db', {readOnly: true});
  const rows = () => db.prepare('SELECT * FROM bookings ORDER BY id').all();
  const show = name => {
    const text = execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'show:bookings'], {cwd, encoding: 'utf8'});
    writeFileSync(output + '/' + name + '.txt', text);
    return text;
  };
  const url = 'http://127.0.0.1:5191/api/bookings';
  const list = async () => (await fetch(url)).json();
  const report = [];
  try {
    const old = await list();
    assert.equal(old.length, 3);
    assert.ok(old.every(b => Array.isArray(b.equipment) && b.equipment.length === 0));
    const post = (date, equipment) => fetch(url, {
      method: 'POST', headers: {'content-type': 'application/json'},
      body: JSON.stringify({roomId: 1, owner: 'Hà', title: 'Họp ' + date, date,
        startTime: '09:00', endTime: '10:00', equipment}),
    });
    const pair = ['Máy chiếu', 'Micro'];
    for (const [day, input, expected] of [
      [16, ['Micro', 'Máy chiếu'], pair], [17, undefined, []], [18, [], []],
      [19, ['Bảng trắng', 'Micro', 'Máy chiếu'], [...pair, 'Bảng trắng']],
    ]) {
      const date = '2026-12-' + day;
      const response = await post(date, input);
      assert.equal(response.status, 201);
      const saved = (await list()).find(b => b.date === date);
      assert.deepEqual(saved.equipment, expected);
      assert.deepEqual(JSON.parse(rows().find(b => b.id === saved.id).equipment), expected);
      report.push('POST ' + (JSON.stringify(input) ?? 'thiếu equipment') + ' → 201 | GET ' + JSON.stringify(saved.equipment));
    }
    const before = rows();
    const snapshot = show('before-invalid');
    for (const invalid of [['Tivi'], ['Micro', 'Tivi'], 'Micro', null]) {
      const response = await post('2026-12-20', invalid);
      assert.equal(response.status, 400);
      const {error} = await response.json();
      assert.match(error, /thiết bị/i);
      assert.deepEqual(rows(), before);
      report.push('POST ' + JSON.stringify(invalid) + ' → 400 | ' + error + ' | ' + rows().length + ' dòng, không đổi');
    }
    assert.equal(show('after-invalid'), snapshot);
    const res = await fetch(url + '/4/reschedule', {method: 'PATCH',
      body: JSON.stringify({startTime: '11:00', endTime: '12:00'})});
    assert.equal(res.status, 200);
    const {booking} = await res.json();
    assert.deepEqual(booking.equipment, pair);
    assert.equal(booking.startTime, '11:00');
    assert.equal(booking.endTime, '12:00');
    const after = rows();
    assert.ok(after[3].cancelled_at);
    assert.deepEqual({...after.at(-1)}, {...before[3], id: 8, start_time: '11:00', end_time: '12:00'});
    const visible = await list();
    assert.ok(!visible.some(b => b.id === 4));
    assert.deepEqual(visible.find(b => b.id === 8), booking);
    assert.deepEqual(visible.filter(b => b.id <= 3), old);
    show('rescheduled');
    report.push('PATCH /4/reschedule → 200 | #4 đã hủy, #8 lúc 11:00–12:00 giữ ' + JSON.stringify(booking.equipment));
    report.push('GET | 3 lịch cũ giữ nguyên. Lịch #4 không còn hiện.');
    console.log(report.join('\n'));
    writeFileSync(output + '/task2.txt', report.join('\n') + '\n');
  } finally {
    db.close();
  }
}
