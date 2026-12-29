# Balancing pendulum

![The logo: a red drop on a pole, leaning on a white cart](dist/images/logo-192.png)

A cart that keeps a pole upright, simulated in [Blood](https://github.com/anomalyco/blood) and shown on a web page. The Blood code runs live while you watch: start, pause, reset or change the speed, push the cart, drag the pole, try ready-made experiments, and change the motor and the physics.

**[Open it in your browser](https://code-in-blood.github.io/Basic-Engineering/balancing-pendulum/).** You can also download the `dist` folder and open `pendulum.html`. It needs no server and no Blood.

## What's in it

| Folder | What it does |
|---|---|
| `physics` | The motion of the cart and pole, their energy, and tests |
| `controller` | Decides how hard the motor pushes. Change this one to try your own ideas |
| `app` | The whole simulator page: its state, buttons, picture, charts and text, compiled to WebAssembly |
| `bundle` | A small Blood program that writes both pages. It holds the About page and copies the code shown there from the source files, so the two always match |
| `page` | The pages' CSS, fonts and pictures, and in `page/blood-web` the ready-made script that connects Blood to the browser |
| `dist` | The built pages |

## Change it and build it

You need Blood 0.0.26, Clang 16 or newer, and `wasm-ld`, which comes with LLVM's `lld`. Run these from this folder, in a terminal on Linux or macOS, or in PowerShell on Windows:

```sh
blood check
blood test
blood build app.root --target wasm32-unknown-unknown --emit cdylib --opt z -o dist/pendulum.wasm
blood run bundle.main
```

The first command downloads [blood-web](https://github.com/anomalyco/blood-web), so it needs the internet.

Then open `dist/pendulum.html`. These commands were run on Linux only. Blood calls its Windows support experimental.

`blood test` tries 8 generated cases for each rule. To try 1,000:

```sh
blood test --release --seeds 1000
```

## How the live page works

The page is written in Blood with [blood-web](https://github.com/anomalyco/blood-web). For each frame, the Blood code moves the simulation forward by the time that has passed, multiplied by the chosen speed. Then it draws the picture and, about 16 times a second, updates the text. It asks for no frames while the simulation is paused, and the browser gives none to a hidden tab.

This project has no JavaScript of its own. WebAssembly can't reach a web page directly, so blood-web's script passes instructions between the two. The build also writes the page's text into the HTML, so it can be read before the script starts.

blood-web is experimental and may change or disappear. The project uses one fixed version of it, commit `49f7dca`, and keeps a copy of the two scripts it needs, with their licence. To use another version, change `rev` in `app/package.blood` and `bundle/package.blood`, run `blood pkg lock`, and copy `blood-dom.min.js` and `blood-canvas2d.min.js` from its `js` folder.

The pages ask no other website for anything: the fonts are in `page/fonts`, with their licences. The logo is drawn in `app/logo.blood`. If you change it, make new PNG files for `page/images` too.

`sitemap.xml`, in the folder above this one, lists the pages for search engines.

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

This doesn't stop a controller that is wrong. It also doesn't stop one that never finishes, which would freeze the page. Someone who can edit the `package.blood` files can also loosen the limits, so check changes to those files.
