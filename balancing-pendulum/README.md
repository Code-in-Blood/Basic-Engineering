# Balancing pendulum

A cart that keeps a pole upright, simulated in [Blood](https://github.com/anomalyco/blood) and shown on a web page. The Blood code runs live while you watch: start, pause, reset or change the speed, push the cart, drag the pole, try ready-made experiments, and change the motor and the physics.

**[Open it in your browser](https://code-in-blood.github.io/Basic-Engineering/balancing-pendulum/).** You can also download the `dist` folder and open `pendulum.html`. It needs no server and no Blood.

## What's in it

| Folder | What it does |
|---|---|
| `physics` | The motion of the cart and pole, their energy, and tests |
| `controller` | Decides how hard the motor pushes. Change this one to try your own ideas |
| `web` | The two functions the page calls, compiled to WebAssembly: one moves the simulation, one reads its values |
| `page` | The simulator page, the About page, their shared `style.css`, and `worker.js`, which runs the Blood code |
| `bundle` | A small Blood program that builds both pages. It copies the code on the About page from the source files, so the two always match |
| `dist` | The built pages |

## Change it and build it

You need Blood 0.0.26, Clang 16 or newer, and `wasm-ld`, which comes with LLVM's `lld`. Run these from this folder, in a terminal on Linux or macOS, or in PowerShell on Windows:

```sh
blood check
blood test
blood build web.run --target wasm32-unknown-unknown --emit cdylib -o dist/pendulum.wasm
blood run bundle.main
```

Then open `dist/pendulum.html`. These commands were run on Linux only. Blood calls its Windows support experimental.

`blood test` tries 8 generated cases for each rule. To try 1,000:

```sh
blood test --release --seeds 1000
```

## How the live page works

The Blood code runs in a Web Worker, which is a background thread, so a slow controller can't freeze the buttons.

For each frame, the page asks the worker to move the simulation forward by the time that has passed, multiplied by the chosen speed. The worker runs that many steps of a millisecond in Blood and sends back the new state. The page draws that state and calculates no physics of its own.

The page never has more than one request waiting, so work can't pile up. It sends none while the simulation is paused or the tab is hidden, and it ends the worker when you leave the page. If a controller takes longer than about 2 seconds to answer, the page stops the worker and tells you.

## The energy rule

With the controller off and nobody pushing, the total energy must never increase. Drag can only take energy out. The test `with no push, energy never increases` checks this on random carts, poles and starting positions.

The rule stops applying when the controller is on, because the motor can add energy.

## What the controller can't do

The controller only gets numbers and returns a number. If it tries to open a file, use the network or read the clock, the build fails. To see this, add this line at the start of `push` in `controller/controller.blood` and run `blood check`:

```blood
let _ = std.sys.Fs.exists("secret.txt")
```

Three things enforce this:

- `push` has no `needs`, and the code that calls it has no file or network access to pass on.
- `controller/package.blood` says `caps: []` and has no `ffi`, so the package can't open that access itself or call C.
- The WebAssembly file imports nothing, so the browser gives it no way out.

This doesn't stop a controller that is wrong or that never finishes, although the page does stop one that hangs. Someone who can edit the `package.blood` files can also loosen the limits, so check changes to those files.
