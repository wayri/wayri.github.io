// Nominal design equations. Values are in the units shown on each control.
function circuitModels() {
    const number = (label, value, min, max) => ({label, value, min, max});
    const choice = (label, options) => ({label, options, value: Object.keys(options)[0]});
    const population = ref => choice(ref + ' assembly', {fit:'Fitted', dnp:'DNP'});
    const fmt = x => String(+x.toPrecision(5));
    const E24 = [10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91];
    const E96 = [100,102,105,107,110,113,115,118,121,124,127,130,133,137,140,143,147,150,154,158,162,165,169,174,
        178,182,187,191,196,200,205,210,215,221,226,232,237,243,249,255,261,267,274,280,287,294,301,309,
        316,324,332,340,348,357,365,374,383,392,402,412,422,432,442,453,464,475,487,499,511,523,536,549,
        562,576,590,604,619,634,649,665,681,698,715,732,750,768,787,806,825,845,866,887,909,931,953,976].map(x=>x/10);
    function standard(x, up = false, series = E24) {
        const scale = 10 ** (Math.floor(Math.log10(x)) - 1);
        const values = [...series,100].map(v => +(v * scale).toPrecision(8));
        return up ? values.find(v => v >= x) : values.reduce((a,b) => Math.abs(x-a) <= Math.abs(x-b) ? a : b);
    }
    const modes = {};
    function add(id, group, name, chip, fields, assumptions, solve) {
        modes[id] = {group, name, chip, fields, assumptions, solve};
    }
    const supply = number('Input (V)',12,5,32);
    const target = number('Target (V)',5,1.5,10);
    const forBuck = 'First-pass continuous-conduction estimate at 150 kHz. Uses ideal switches and fixed 1 kΩ feedback bottom resistor on ADJ. C1 and D1 are placeholders. Verify TI selection charts, diode and switch losses, inductor saturation, capacitor ESR, loop stability, ratings and cooling before building.';
    for (const fixed of [false,true]) {
        add(fixed?'buck5':'buck','Switching regulators',fixed?'LM2596 · fixed 5 V':'LM2596 · adjustable buck','lm2596',{
            vin:supply, ...(!fixed && {target}), amps:number('Load (A)',1,.2,3),
            ripple:number('ΔIL target (%)',30,10,60), cap:number('C2 (µF)',330,10,4700),
            extra:population('C3'), second:number('C3 (µF)',100,1,4700),
            esr:number('ESR per cap (mΩ)',80,1,500),
            tune:choice('Sizing',{auto:fixed?'Auto · E24':'Auto · E96 / E24',manual:'Manual'}),
            ...(!fixed && {upper:number('R2 (Ω)',3000,10,10000)}), inductance:number('L1 (µH)',82,1,2200)
        },forBuck,s=>{
            const auto=s.tune==='auto', goal=fixed?5:s.target;
            const r=auto?standard(1000*(goal/1.23-1),false,E96):s.upper;
            const v=fixed?5:1.23*(1+r/1000);
            if (v>=s.vin || v>10.5) return {error:'Choose an output below the input and at most 10.5 V for this example.'};
            const duty=v/s.vin;
            const factor=v*(1-duty)/.15;
            const l=auto?standard(factor/(s.amps*s.ripple/100),true):s.inductance;
            const di=factor/l, peak=s.amps+di/2, fit=s.extra==='fit';
            const c=s.cap+(fit?s.second:0);
            const dv=di*(1000/(8*.15*c)+s.esr/(fit?2:1));
            const warnings=[];
            if (l>1000) warnings.push('Large inductance. Check available parts and transient response.');
            if (s.vin-v<2) warnings.push('Low headroom. Regulation may be lost.');
            if (di>=2*s.amps) warnings.push('Discontinuous current. CCM ripple and duty estimates are invalid.');
            if (peak>3) warnings.push('Check peak switch current and inductor rating.');
            if (!auto) warnings.push('Manual sizing. Targets are advisory.');
            return {
                ic:fixed?'LM2596-5.0':'LM2596-ADJ',
                pins:['1 VIN VIN','5 ON/OFF GND','3 GND GND','2 OUT SW','4 FB '+(fixed?'VOUT':'FB')],
                branches:[['SW','L1',fmt(l)+'uH','VOUT'],['GND','D1','Schottky','SW'],
                    ...fixed?[]:[['VOUT','R2',fmt(r)+'R','FB'],['FB','R1','1k','GND']],
                    ['VIN','C1','100u','GND'],['VOUT','C2',s.cap+'u','GND'],['VOUT','C3',s.second+'u','GND',!fit]],
                metrics:['Nominal output',fmt(v)+' V','Inductor',fmt(l)+' µH'],
                formula:'D ≈ Vout / Vin · ΔIL = Vout (1 − D) / (L × 150 kHz)',
                detail:'Duty '+fmt(duty*100)+'% · ΔIL '+fmt(di*1000)+' mA pp · Peak '+fmt(peak)+' A · '+fmt(c)+' µF · ΔV ≈ '+fmt(dv)+' mV pp'+(fixed?'':' · R2 '+fmt(r)+' Ω · '+fmt(100*(v/goal-1))+'% vs target'),
                summary:s.vin+' V in / '+s.amps+' A load / '+fmt(v)+' V nominal / '+fmt(l)+' uH',
                warning:warnings.join(' '), tuned:{inductance:l, ...(!fixed && {upper:r})}
            };
        });
    }
    const linear = 'Nominal 1.25 V reference. Ignores adjustment current, tolerances and thermal shutdown. Allow about 3 V differential and verify minimum load, heat sinking and protection diodes.';
    for (const current of [false,true]) {
        add(current?'current':'linear','Linear regulators',current?'LM317 · current source':'LM317 · voltage regulator','lm317',{
            vin:supply,...(current?{ma:number('Target (mA)',100,10,1000),load:number('Load drop (V)',3,0,28)}:
                {target,ma:number('Load (mA)',100,0,1000)}),
            tune:choice('Sizing',{auto:'Auto · E24',manual:'Manual'}),
            resistor:number(current?'R1 (Ω)':'R2 (Ω)',current?12:360,.5,10000),
            bypass:population('C1')
        },linear,s=>{
            const r=s.tune==='auto'?standard(current?1250/s.ma:120*(s.target/1.25-1)):s.resistor;
            const v=current?s.load+1.25:1.25*(1+r/120);
            const i=current?1.25/r:s.ma/1000+1.25/120;
            if(i>1.5||v>=s.vin)return {error:'Reduce the load or output setting. The requested operating point is outside this example.'};
            const loss=(s.vin-v)*i;
            return {ic:'LM317',pins:['3 IN VIN','1 ADJ '+(current?'LOAD':'ADJ'),'2 OUT VOUT'],
                branches:[['VIN','C1','100n','GND',s.bypass==='dnp'],['VOUT','R1',current?fmt(r)+'R':'120R',current?'LOAD':'ADJ'],
                    ...current?[]:[['ADJ','R2',fmt(r)+'R','GND']]],
                metrics:current?['Load current',fmt(i*1000)+' mA','R1 loss',fmt(1.25*i)+' W']:['Output',fmt(v)+' V','Total current',fmt(i*1000)+' mA'],
                formula:current?'Iload ≈ 1.25 V / R1':'Vout ≈ 1.25 V × (1 + R2 / R1)',
                detail:'IC dissipation ≈ '+fmt(loss)+' W · '+(current?'R1':'R2')+' = '+fmt(r)+' Ω',
                summary:s.vin+' V in / '+fmt(v)+' V at OUT / '+fmt(i*1000)+' mA',
                warning:s.vin-v<3?'Insufficient headroom for this estimate.':loss>1?'Check heatsink and junction temperature.':'',tuned:{resistor:r}};
        });
    }
    for (const mono of [false,true]) {
        add(mono?'pulse':'oscillator','Timers',mono?'NE555 · one-shot':'NE555 · oscillator','ne555',{
            volts:number('Supply (V)',5,5,15),ra:number('R1 (kΩ)',10,1,1000),
            ...(!mono && {rb:number('R2 (kΩ)',47,1,1000)}),
            cap:number('C1 (nF)',100,1,100000),extra:population('C2'),second:number('C2 (nF)',10,1,100000)
        },'Ideal thresholds of one and two thirds of the supply. The one-shot expects a short external active-low trigger. Leakage and propagation delays are omitted.',s=>{
            const c=s.cap+(s.extra==='fit'?s.second:0),high=(mono?1.1*s.ra:.693*(s.ra+s.rb))*c/1000;
            const low=mono?0:.693*s.rb*c/1000;
            return {ic:'NE555',pins:['8 VCC VCC','4 RESET VCC','2 TRIG '+(mono?'TRIGGER':'TIME'),'1 GND GND','3 OUT OUT','7 DISCH '+(mono?'TIME':'DIS'),'6 THRES TIME','5 CONT CTRL'],
                branches:[['VCC','R1',s.ra+'k',mono?'TIME':'DIS'],...mono?[]:[['DIS','R2',s.rb+'k','TIME']],
                    ['TIME','C1',s.cap+'n','GND'],['TIME','C2',s.second+'n','GND',s.extra==='dnp'],['CTRL','C3','10n','GND'],['VCC','C4','100n','GND']],
                metrics:mono?['Pulse',fmt(high)+' ms','Timing C',fmt(c)+' nF']:['Frequency',fmt(1000/(high+low))+' Hz','Duty',fmt(100*high/(high+low))+'%'],
                formula:mono?'t ≈ 1.1 R1 C':'T ≈ 0.693 (R1 + 2 R2) C',
                detail:'High '+fmt(high)+' ms'+(mono?' · Trigger below '+fmt(s.volts/3)+' V':' · Low '+fmt(low)+' ms'),
                summary:s.volts+' V supply / '+fmt(high)+' ms high / '+fmt(c)+' nF timing'};
        });
    }
    add('sense','Measurement','INA180 · high-side shunt','ina180',{
        volts:number('Supply (V)',3.3,2.7,5.5),bus:number('Bus (V)',12,0,26),amps:number('Current (A)',2,0,100),
        shunt:number('R1 (mΩ)',10,.01,100),gain:choice('Gain (V/V)',{20:'A1 · 20',50:'A2 · 50',100:'A3 · 100',200:'A4 · 200'}),
        extra:population('C2'),second:number('C2 (nF)',10,.1,10000)
    },'INA180 SOT-23 pinout A. Assumes a high-impedance ADC. Output estimate ignores offset, bandwidth, swing limits and gain error. Check shunt rating and Kelvin connections.',s=>{
        const drop=s.shunt*s.amps/1000, out=drop*Number(s.gain), fit=s.extra==='fit';
        const ic='INA180A'+([20,50,100,200].indexOf(Number(s.gain))+1);
        return {ic,pins:['3 IN+ BUS','4 IN- LOAD','5 VS VCC','1 OUT OUT','2 GND GND'],
            branches:[['BUS','R1',s.shunt+'m','LOAD'],['VCC','C1','100n','GND'],['OUT','R2','1k','ADC'],['ADC','C2',s.second+'n','GND',!fit]],
            metrics:['Ideal output',fmt(out)+' V','Shunt loss',fmt(drop*s.amps)+' W'],
            formula:'Vout = I × R1 × gain',detail:'Drop '+fmt(drop*1000)+' mV · '+(fit?'ADC pole '+fmt(1e6/(2*Math.PI*s.second))+' Hz':'ADC capacitor omitted'),
            summary:s.bus+' V bus / '+s.volts+' V supply / '+s.amps+' A / '+fmt(out)+' V ideal',
            warning:drop>s.bus?'Shunt drop exceeds the bus.':out>s.volts-.2?'Check output saturation near the supply.':''};
    });
    for (const high of [false,true]) {
        add(high?'rc-high':'rc-low','Passive networks',high?'RC · high-pass':'RC · low-pass','',{
            freq:number('Signal (Hz)',1000,.01,1e7),amplitude:number('Peak (V)',1,.001,100),
            r:number('R1 (kΩ)',10,.01,1000),cap:number('C1 (nF)',10,.01,100000),
            extra:population('C2'),second:number('C2 (nF)',10,.01,100000)
        },'Ideal voltage source and unloaded output. C2 is parallel to C1 when fitted.',s=>{
            const c=s.cap+(s.extra==='fit'?s.second:0),fc=1e6/(2*Math.PI*s.r*c),x=s.freq/fc;
            const gain=(high?x:1)/Math.hypot(1,x);
            return {branches:[['VIN',high?'C1':'R1',high?s.cap+'n':s.r+'k','VOUT'],['VOUT',high?'R1':'C1',high?s.r+'k':s.cap+'n','GND'],
                [high?'VIN':'VOUT','C2',s.second+'n',high?'VOUT':'GND',s.extra==='dnp']],
                metrics:['Cutoff',fmt(fc)+' Hz','Output peak',fmt(gain*s.amplitude)+' V'],
                formula:'fc = 1 / (2π R1 C)',detail:'Gain '+fmt(20*Math.log10(gain))+' dB · Phase '+fmt((high?90:0)-Math.atan(x)*180/Math.PI)+'°',
                summary:s.freq+' Hz / '+s.amplitude+' V peak / '+fmt(fc)+' Hz cutoff'};
        });
    }
    return modes;
}
