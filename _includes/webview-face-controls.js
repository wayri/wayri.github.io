const abort = new AbortController();
let demo, hasScreen = false, hasLED = false, dial = 25, choosing = false;
const installed = new Set();
const controls = [...document.querySelectorAll('.controls button:not(#cancel-face)')];
const cancelFace = document.querySelector('#cancel-face');
let faceAbort;
cancelFace.onclick = () => faceAbort?.abort();
viewer.addEventListener('error', event => {
  status.textContent = event.detail.message;
});
function paintScreen() {
  if (!hasScreen || !demo?.active) return;
  demo.drawDisplay('screen', (ctx, canvas) => {
    ctx.fillStyle = '#081a35'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#4ce4c1'; ctx.font = '32px sans-serif';
    ctx.fillText('VIRTUAL PANEL', 24, 56);
    ctx.fillStyle = '#ffffff'; ctx.font = '24px sans-serif';
    ctx.fillText(`Dial: ${dial}`, 24, 106);
    ctx.fillStyle = '#ff527d'; ctx.fillRect(24, 146, dial * 4, 30);
  });
}
async function choose(id, install) {
  if (!demo?.active || choosing) return;
  choosing = true;
  faceAbort = new AbortController();
  const abortFace = () => faceAbort?.abort();
  abort.signal.addEventListener('abort', abortFace, {once:true});
  cancelFace.disabled = false;
  controls.forEach(button => button.disabled = true);
  status.textContent = `Select a planar face for the virtual ${id}.`;
  try {
    const face = await viewer.pickDemoFace({signal:faceAbort.signal});
    if (!demo.active) return;
    if (installed.has(id)) {
      demo.remove(id);
      installed.delete(id);
      if (id === 'screen') hasScreen = false;
      if (id === 'status') hasLED = false;
    }
    install(face);
    installed.add(id);
    status.textContent = `Virtual ${id} attached. The design is unchanged.`;
  } catch (error) {
    status.textContent = error.name === 'AbortError' ? 'Face selection cancelled.' : error.message;
  } finally {
    choosing = false;
    cancelFace.disabled = true;
    abort.signal.removeEventListener('abort', abortFace);
    faceAbort = null;
    controls.forEach(button => button.disabled = !demo?.active);
  }
}
document.querySelector('#screen').onclick = () => choose('screen', face => {
  demo.addDisplay('screen', {face, mode:'tft', width:512, height:384,
    onPress: event => {
      if (event.uv) status.textContent =
        `Display UV: ${event.uv.x.toFixed(2)}, ${event.uv.y.toFixed(2)}`;
    }
  });
  hasScreen = true;
  paintScreen();
});
document.querySelector('#led').onclick = () => choose('status', face => {
  demo.addLED('status', {face, color:'#65ff84', on:false, brightness:Number(document.querySelector('#brightness').value)});
  hasLED = true;
  document.querySelector('#brightness').disabled = false;
});
document.querySelector('#button').onclick = () => choose('start', face => {
  demo.addButton('start', {face, label:'Virtual start',
    onPress: () => { if (hasLED && demo.active) demo.setLED('status', true); },
    onRelease: () => { if (hasLED && demo.active) demo.setLED('status', false); }
  });
  demo.bindKey('Space', {id:'start', action:'press'});
});
document.querySelector('#knob').onclick = () => choose('level', face => {
  demo.addKnob('level', {face, min:0, max:100, step:1, value:dial,
    onChange: event => { dial = event.value; paintScreen(); }
  });
  demo.bindKey('ArrowUp', {id:'level', action:'increment', repeat:true});
  demo.bindKey('ArrowDown', {id:'level', action:'decrement', repeat:true});
});
document.querySelector('#brightness').oninput = event => {
  if (hasLED && demo?.active) demo.setLED('status', {
    on:true, color:'#65ff84', brightness:Number(event.target.value)
  });
};
document.querySelector('#focus').onclick = () => demo?.focus();
try {
  const loaded = await loadBoard({view:'3d', signal:abort.signal});
  if (loaded) {
    demo = new DemoController(viewer);
    demo.addEventListener('error', event => {
      status.textContent = `${event.detail.phase}: ${event.detail.error.message}`;
    });
    demo.addEventListener('suspend', () => {
      controls.forEach(button => button.disabled = true);
      document.querySelector('#brightness').disabled = true;
      status.textContent = 'The scene changed. Recreate the controller and choose new faces.';
    });
    controls.forEach(button => button.disabled = false);
    status.textContent = 'Board loaded. Choose actual model faces to add virtual controls.';
  }
} catch (error) { status.textContent = error.message; }
window.addEventListener('pagehide', () => {
  abort.abort(); demo?.dispose(); viewer.dispose();
}, {once:true});
