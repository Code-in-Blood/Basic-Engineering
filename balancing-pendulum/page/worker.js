// Runs the Blood simulator away from the page, so a slow controller can't freeze the buttons.
// It has no timer: it moves only when the page sends 'tick', so it stops whenever the page does.
let sim, at, mem, state, out;
let on = true, held = false, shove = 0, shoveLeft = 0, motorLimit = 0;
let owed = 0, time = 0, steps = 0;
let low = null, rise = 0; // the energy check: lowest energy since the last touch, and biggest rise above it

// Four Blood structs, one after the other: State (4 numbers), World (6), Gains (5) and Readout (11).
const WORLD = 4 * 8, GAINS = 10 * 8, READOUT = 15 * 8, LIMIT = 14;

const touched = () => { low = null; rise = 0; };
const applyLimit = () => { mem[LIMIT] = on && !held ? motorLimit : 0; };
const force = () => (shoveLeft > 0 ? shove : 0);

const orders = {
  boot({ wasm, settings, start }) {
    sim = new WebAssembly.Instance(new WebAssembly.Module(wasm), {}).exports; // it imports nothing
    sim.__wasm_call_ctors?.();
    at = sim.blood_alloc(26 * 8, 16) >>> 0;
    mem = new Float64Array(sim.memory.buffer, at, 26);
    state = mem.subarray(0, 4);
    out = mem.subarray(15, 26);
    for (const slot in settings) orders.set({ slot: +slot, value: settings[slot] });
    on = start.on;
    state.set(start.state);
    time = start.time; steps = start.steps;
    applyLimit();
    report();
  },
  set({ slot, value }) {
    mem[slot] = value;
    if (slot === LIMIT) { motorLimit = value; applyLimit(); }
    touched();
  },
  motor({ value }) { on = value; applyLimit(); touched(); },
  shove({ value }) { shove = value; shoveLeft = 100; touched(); },
  hold({ angle }) { held = true; state[1] = state[3] = 0; state[2] = angle; shoveLeft = 0; applyLimit(); touched(); },
  drop() { held = false; applyLimit(); touched(); },
  place({ state: s, restart }) {
    state.set(s);
    shoveLeft = 0; owed = 0;
    if (restart) time = steps = 0;
    touched();
  },
  tick({ ms }) {
    if (ms && !held) {
      owed += ms;
      let left = Math.floor(owed);
      owed -= left; time += left / 1000; steps += left;
      const pushed = Math.min(left, shoveLeft);
      if (pushed) { sim.pendulum_run(at, at + WORLD, at + GAINS, shove, pushed); shoveLeft -= pushed; left -= pushed; touched(); }
      if (left) sim.pendulum_run(at, at + WORLD, at + GAINS, 0, left);
    }
    report();
  },
};

function report() {
  sim.pendulum_read(at + READOUT, at, at + WORLD, at + GAINS, force());
  const [motor, cartAccel, poleAccel, motion, height, motorPower, dragLoss, ...asks] = out;
  const energy = motion + height;
  if (!on && !held && !shoveLeft) { low = Math.min(low ?? energy, energy); rise = Math.max(rise, energy - low); }
  postMessage({
    state: [...state], time, steps, on, held, shove: force(), rise,
    motor, cartAccel, poleAccel, motion, height, energy, motorPower, dragLoss, asks,
  });
}

onmessage = e => orders[e.data.do](e.data);
