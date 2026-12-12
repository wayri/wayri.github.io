const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const source = readFileSync(join(__dirname, '../_includes/circuit-models.js'), 'utf8');
const models = vm.runInNewContext(source + '\ncircuitModels()');

function solve(id, changes = {}) {
    const model = models[id];
    const initial = Object.fromEntries(Object.entries(model.fields).map(([k,v]) => [k,v.value]));
    return model.solve({...initial, ...changes});
}

test('buck selects standard values, scales L with load and rejects step-up operation', () => {
    const buck = solve('buck', {target:3.3});
    assert.equal(buck.tuned.upper,1690);
    assert.equal(buck.metrics[1],'3.3087 V');
    assert.equal(buck.tuned.inductance,56);
    assert.ok(solve('buck',{amps:2,target:3.3}).tuned.inductance < 56);
    assert.ok(solve('buck',{vin:5,target:7}).error);
    assert.equal(solve('buck',{tune:'manual',upper:1000,inductance:100}).metrics[1],'2.46 V');
    assert.ok(solve('buck5').pins.includes('4 FB VOUT'));
    assert.ok(!solve('buck5').branches.some(row=>row[1]==='R2'));
});

test('DNP changes the modeled capacitance and retains the saved branch', () => {
    const buck = solve('buck',{extra:'dnp'});
    assert.match(buck.detail,/330 µF/);
    assert.equal(buck.branches.find(row=>row[1]==='C3')[4],true);
    assert.equal(solve('pulse',{extra:'dnp'}).metrics[1],'1.1 ms');
    assert.equal(solve('pulse').metrics[1],'1.21 ms');
    assert.equal(solve('oscillator').metrics[1],'126.14 Hz');
    assert.match(solve('sense',{extra:'dnp'}).detail,/omitted/);
});

test('linear regulator, programmable sense gain and complementary RC responses', () => {
    assert.equal(solve('linear').metrics[1],'5 V');
    assert.equal(solve('current',{tune:'manual',resistor:25}).metrics[1],'50 mA');
    assert.equal(solve('sense',{gain:'50'}).metrics[1],'1 V');
    const outputs = ['rc-low','rc-high'].map(id=>parseFloat(solve(id).metrics[3]));
    assert.ok(Math.abs(Math.hypot(...outputs)-1)<1e-5);
});
