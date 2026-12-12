// Each row is a real, wired two-terminal branch between local net labels.
// DNP preserves the design nets, but the model excludes the unpopulated part.
function circuitSheet(model, result, {uuid, root, line, pin, library, symbol, wire, label, note, junction, quote, stroke}) {
    const parts = [];
    const defs = [library.slice(0,-1)];
    const twoPin = (id, shape, length) => defs.push(
        '(symbol "Lab:'+id+'" (pin_numbers (hide yes)) (pin_names (hide yes)) (in_bom yes) (on_board yes)' +
        '(symbol "'+id+'_0_1" '+shape+') (symbol "'+id+'_1_1" '+
        pin('passive',-5,0,0,length,'',id==='D'?2:1)+pin('passive',5,0,180,length,'',id==='D'?1:2)+'))');
    twoPin('L',line([-3,0],[-2,1],[-1,0],[0,1],[1,0],[2,1],[3,0]),2);
    // KiCad diode convention: pin 1 cathode, pin 2 anode.
    twoPin('D',line([-1.5,-1.5],[-1.5,1.5],[1.5,0],[-1.5,-1.5])+line([1,1.5],[1.5,1.5],[1.5,-1.5],[2,-1.5]),3.5);
    const x = 113, y = 98;
    const buck = model.chip === 'lm2596';
    if (result.ic) {
        const left = Math.ceil(result.pins.length/2);
        const pins = result.pins.map((entry,i)=>{
            const [number,name,net] = entry.split(' ');
            const side = i<left ? -1 : 1;
            const count = side<0 ? left : result.pins.length-left;
            const dy = ((side<0?i:i-left)-(count-1)/2)*7;
            const end = x+side*28;
            if (!buck || (side<0 && net!=='VIN')) parts.push(wire(x+side*15,y+dy,end,y+dy),label(net,side<0?end:x+18,y+dy));
            return pin('passive',side*15,-dy,side<0?0:180,4,name,number);
        });
        defs.push('(symbol "Lab:Controller" (pin_names (offset 1)) (in_bom yes) (on_board yes)'+
            '(symbol "Controller_0_1" (rectangle (start -11 15) (end 11 -15) '+stroke+' (fill (type none))))'+
            '(symbol "Controller_1_1" '+pins.join(' ')+'))');
        parts.push(symbol('Controller','U1',result.ic,x,y,y-19,y-17));
    }
    const center = result.ic?171:145;
    if (buck) {
        // Follow the switching current path left to right. A common return runs beneath it.
        const components = Object.fromEntries(result.branches.map(row => [row[1],row]));
        const branch = (ref,px,py,angle) => {
            const [, ,value,,dnp] = components[ref];
            let instance = symbol(ref[0],ref,value,px,py,py-3,py+3);
            if (angle) {
                instance = instance.replace('(at '+px+' '+py+' 0)', '(at '+px+' '+py+' '+angle+')')
                    .replace('(at '+px+' '+(py-3)+' 0)', '(at '+(px+6)+' '+(py-1)+' 0)')
                    .replace('(at '+px+' '+(py+3)+' 0)', '(at '+(px+6)+' '+(py+1.5)+' 0)');
            }
            if (dnp) {
                instance = instance.replace('(dnp no)','(dnp yes)').replace('(in_bom yes)','(in_bom no)');
                parts.push(note('DNP',px+6,py+5));
            }
            parts.push(instance);
        };
        const sw=94.5,fb=111,gnd=128;
        parts.push(wire(70,91,80,91),label('VIN',70,91),wire(80,91,98,91),junction(80,91),
            wire(80,91,80,105),wire(80,115,80,gnd),label('GND',80,gnd),
            wire(128,sw,138,sw),label('SW',130,sw),junction(138,sw),wire(138,sw,148,sw),
            wire(138,sw,138,105),wire(138,115,138,gnd),label('GND',138,gnd),
            wire(158,sw,168,sw),junction(168,sw),wire(168,sw,183,sw),junction(183,sw),
            wire(183,sw,198,sw),label('VOUT',189,sw),
            wire(128,101.5,132,101.5),wire(132,101.5,132,fb),wire(132,fb,168,fb),
            wire(138,gnd,168,gnd),wire(168,gnd,183,gnd),junction(183,gnd),wire(183,gnd,198,gnd));
        branch('C1',80,110,270);
        branch('L1',153,sw,0);
        branch('D1',138,110,90);
        for (const [ref,px] of [['C2',183],['C3',198]]) {
            branch(ref,px,110,270);
            parts.push(wire(px,sw,px,105),wire(px,115,px,gnd));
        }
        if (components.R2) {
            branch('R2',168,103,270);
            branch('R1',168,119,270);
            parts.push(wire(168,sw,168,98),wire(168,108,168,fb),junction(168,fb),
                wire(168,fb,168,114),wire(168,124,168,gnd),junction(168,gnd),label('FB',151,fb));
        } else {
            parts.push(wire(168,sw,168,fb));
        }
    } else result.branches.forEach(([start,ref,value,end,dnp],i)=>{
        const cy = 98 + (i-(result.branches.length-1)/2)*10;
        let instance = symbol(ref[0],ref,value,center,cy,cy-2.6,cy+2.6);
        if (dnp) {
            instance = instance.replace('(dnp no)','(dnp yes)').replace('(in_bom yes)','(in_bom no)');
            parts.push(note('DNP',center+21,cy));
        }
        parts.push(instance,wire(center-19,cy,center-5,cy),wire(center+5,cy,center+19,cy),
            label(start,center-19,cy),label(end,center+10,cy));
    });
    const edge=buck?75:result.ic?89:124;
    parts.push(note(model.name,edge,59),note(result.summary,edge,63),
        note('Study only / external sources and loads / verify ratings and stability',edge,137));
    return '(kicad_sch (version 20250114) (generator "eeschema") (uuid '+root+') (paper "A4")'+
        '(title_block (title '+quote(model.name)+'))'+defs.join('\n')+')\n'+parts.join('\n')+'\n)';
}
