/* Input validation and date handling.  TZ=Asia/Damascus node tests/test_input.js */
const assert = require('assert');
for (const f of ['input-check', 'engine/fao56', 'engine/crops', 'engine/soils', 'engine/waterbalance']) require('../js/' + f + '.js');
const { Input, Fao56, Crops, Soils, WaterBalance } = globalThis.GCSAR;

assert.strictEqual(Input.isoDate('05/03/2026'), '2026-03-05');
assert.strictEqual(Input.isoDate('2026-02-30'), null);
const p = Input.datedLines('15/03/2026, 40\n2026-03-20 12,5\n2026-03-21, -7\n2026-03-22,-3\nxx');
assert.deepStrictEqual(p.rows, [{ date: '2026-03-15', value: 40 }, { date: '2026-03-20', value: 12.5 }]);
assert.deepStrictEqual(p.bad.map(b => b.line), [3, 4, 5]);

const field = key => ({ crop: Crops.get(key), soil: { ...Soils.SOILS.loam }, irrigation: { efficiency: 0.75 } });
for (const key of Crops.keys) assert.deepStrictEqual(Input.fieldErrors(field(key)), [], key);   // every library crop is accepted
for (const k of ['kcIni', 'zrMax', 'p']) { const f = field('maize'); f.crop[k] = null; assert.strictEqual(Input.fieldErrors(f).length, 1, k); }
{ const f = field('maize'); f.soil.thetaWP = null; assert.ok(Input.fieldErrors(f).length >= 1); }
assert.strictEqual(Input.esc('<img src="x">'), '&lt;img src=&quot;x&quot;&gt;');

assert.strictEqual(Fao56.doy(new Date(2022, 5, 15)), 166);                                         // summer time
const run = (a, b) => WaterBalance.run({ crop: Crops.get('maize'), soil: { ...Soils.SOILS.loam }, sowingDate: a, endDate: b, weather: [] });
const days = run('2022-03-01', '2022-05-01').days;
assert.strictEqual(days.length, 62); assert.strictEqual(days[61].Date, '2022-05-01');
assert.throws(() => run('2026-03-01', '2026-02-01'), /تاريخ/);
console.log('PASS  input validation and dates');
