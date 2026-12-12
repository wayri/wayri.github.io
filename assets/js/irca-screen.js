(() => {
    'use strict';
    window.IRCAMiniScreen = {
        attach(viewer, { DemoController = KiCadWebView.DemoController, onControls = () => {}, onInteract = () => {}, onReady = () => {}, onStatus = () => {}, onFocusChange = () => {}, getViewport = () => ({ width: 1, height: 1 }) } = {}) {
            let demo, pressed, disposed = false, focused = false, savedCamera;
            const state = { green: true, amber: false, brightness: 50, contrast: 50 };
            const mapped = new Set();
            let dialFrame = 0;
            function update() { onControls({ ...state, mapped: [...mapped] }); }
            function install(id, reference, kind, options) {
                try {
                    demo[kind](id, { anchor: { reference, face: 'top' }, ...options });
                    mapped.add(id);
                } catch (error) { console.warn('IRCA', reference, error.message); }
            }
            function toggle(id) {
                const on = !state[id];
                if (mapped.has(id)) demo.setLED(id, { on });
                state[id] = on;
                update();
            }
            function mapControls() {
                install('green', 'D4', 'addLED', { on: state.green, color: '#41ff89' });
                install('amber', 'D5', 'addLED', { on: state.amber, color: '#ffb633' });
                for (const [id, reference, action] of [
                    ['home', 'SW1', () => ui.show('home')],
                    ['left', 'SW2', () => toggle('green')],
                    ['right', 'SW3', () => toggle('amber')],
                    ['camera', 'SW6', () => ui.show('camera')]
                ]) install(id, reference, 'addButton', {
                    onPress: onInteract, onRelease: event => { if (!event.cancelled) action(); }
                });
                for (const [id, reference] of [['brightness', 'SW4'], ['contrast', 'SW5']]) {
                    install(id, reference, 'addKnob', {
                        min: 0, max: 100, step: 1, value: state[id],
                        onChange({ value }) {
                            onInteract(); state[id] = value; update();
                            if (!ui.show('camera') && !dialFrame) dialFrame = requestAnimationFrame(() => {
                                dialFrame = 0; paint();
                            });
                        }
                    });
                }
                update();
            }
            function control(id, value) {
                if (!demo?.active || !mapped.has(id)) return;
                if (id === 'brightness' || id === 'contrast') demo.setKnob(id, value);
                else { demo.press(id); demo.release(id); }
            }
            const ui = IRCAMiniUI.create({ navigate: path => window.location.assign(new URL(path, document.baseURI)), onChange: () => paint() });
            function paint() {
                if (!demo?.active || disposed) return;
                demo.drawDisplay('site-screen', (ctx, canvas) => ui.draw(ctx, canvas, state));
            }
            function exit() {
                if (!focused) return;
                focused = false;
                if (!viewer.disposed) viewer.setDemoInteraction?.(false);
                onFocusChange(false);
                if (savedCamera && !viewer.disposed && viewer.view === '3d') viewer.setCamera3D(savedCamera);
                savedCamera = null;
            }
            function resetControls() {
                if (dialFrame) cancelAnimationFrame(dialFrame);
                dialFrame = 0; pressed = null; mapped.clear(); update(); onReady(false);
            }
            function clear() { exit(); demo?.dispose(); demo = null; resetControls(); }
            function bind() {
                if (disposed || viewer.view !== '3d' || viewer.path !== 'IRCA.kicad_pcb') return false;
                clear();
                try {
                    demo = new DemoController(viewer);
                    demo.addDisplay('site-screen', {
                        anchor: { reference: 'U2', face: 'top', faceSelection: 'outermost', minFaceAreaMm2: 300 }, mode: 'tft', width: 1024, height: 768,
                        onPress: event => { onInteract(); pressed = event.uv ? { ...event.uv } : null; },
                        onRelease: event => {
                            const start = pressed; pressed = null;
                            if (!event.cancelled && start && event.uv && Math.hypot(start.x - event.uv.x, start.y - event.uv.y) < .05) ui.press(event.uv);
                        }
                    });
                    const face = demo.getFace('site-screen');
                    if (!face.normal || face.width < 10 || face.height < 10) throw new Error('The display model is not ready.');
                    demo.addEventListener('suspend', resetControls);
                    demo.addEventListener('error', () => { onStatus('Mini display unavailable. The board viewer remains interactive.'); });
                    if (demo.addButton) mapControls();
                    paint(); onReady(true); onStatus('Tap the display to explore or use the board controls.');
                    return true;
                } catch (error) { clear(); onStatus('Mini display unavailable: ' + error.message); return false; }
            }
            function reframe() {
                if (!focused || !demo?.active) return;
                const face = demo.getFace('site-screen'), viewport = getViewport();
                const aspect = Math.max(.1, viewport.width / Math.max(1, viewport.height));
                const distance = Math.max(face.height, face.width / aspect) * 1.4;
                viewer.setCamera3D({ position: face.center.map((value, i) => value + face.normal[i] * distance), target: [...face.center], up: face.up || [0, 1, 0] });
            }
            function focus() {
                if (disposed || viewer.view !== '3d') return false;
                if (!demo?.active && !bind()) return false;
                onInteract(); viewer.clearSelection(); viewer.setInspectorOpen(false);
                if (!focused) {
                    savedCamera = viewer.getCamera3D(); focused = true;
                    viewer.setDemoInteraction?.(true); onFocusChange(true);
                }
                reframe();
                return true;
            }
            const viewChanged = () => { if (viewer.view !== '3d') clear(); };
            viewer.addEventListener('modelsready', bind);
            viewer.addEventListener('viewchange', viewChanged);
            function dispose() {
                if (disposed) return;
                clear(); disposed = true; ui.dispose();
                viewer.removeEventListener('modelsready', bind); viewer.removeEventListener('viewchange', viewChanged);
                viewer.removeEventListener('dispose', dispose);
            }
            viewer.addEventListener('dispose', dispose);
            return { focus, exit, reframe, control,
                getPresentationFrame() {
                    if (!demo?.active || disposed) return null;
                    const face = demo.getFace('site-screen');
                    return face.normal ? {normal: [...face.normal], up: [...(face.up || [0, 1, 0])]} : null;
                },
                showCamera() { if (focus()) ui.show('camera'); }, dispose };
        }
    };
})();
