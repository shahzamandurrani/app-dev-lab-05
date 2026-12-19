# Lab 05 starter — Animation Playground

One screen, one box, one button per animation. Press a button and the box does that one
thing, so you can see each `Animated` call on its own before you use it in the lab.

```sh
npm install
npm start                 # Metro, in its own terminal
npm run android           # build + install on the emulator or a phone
npm test                  # the shared tests (see the note below)
```

> **About `__tests__/shared.test.js`.** It grades **the lab**, not this playground: the Welcome
> animation, the photo picker, and the photo rendering on a post. Those live in your Lab 4 +
> Assignment 4 app, so **copy this file into that project** and run it there. Run it here and it
> fails every case, because the playground has no Welcome screen and no feed - that is expected,
> not a broken starter.

**`react-native-image-picker` is already set up here** — it is in `package.json` and the lockfile,
and its two Android permissions are already in the manifest. `npm install` brings it down; then
`import { launchImageLibrary } from 'react-native-image-picker'` and call it. Nothing to link by
hand. `COMPONENTS.md` shows the call, its options, and the three results it can return.

| Button | What runs | Where it is in `src/App.js` |
|---|---|---|
| **Slide** | `Animated.timing` on `translateX`, eased with `Easing.out(Easing.quad)` | `runSlide` |
| **Pop** | `Animated.spring` on `scale` — no duration, physics decides | `runPop` |
| **Fade** | `Animated.timing` on `opacity` | `runFade` |
| **Rise** | `Animated.parallel` — `translateY` and `opacity` together | `runRise` |
| **Play all** | `Animated.sequence` — the four above, in order, finishing with the parallel | `runAll` |
| **Reset** | `setValue` on every value — a jump, not an animation | `reset` |

**The numbers are not the lab's numbers.** The constants at the top of `src/App.js`
(`SLIDE_FROM`, `POP_TENSION`, `FADE_MS`, …) are this playground's own. Change one, press the
button again, and watch what it does — that is what this screen is for. Then pick your own
values for the lab; copying these across will not give you the lab's motion.

## See it before you build it

| | |
|---|---|
| ![Each button and what it does to the box](docs/playground-buttons.png) | ![Which animation drives which element in Lab 5](docs/which-animation-where.png) |
| **This starter** — one box, one button per call | **The lab** — four elements, one call each |

- [`docs/welcome-animation.mp4`](docs/welcome-animation.mp4) — **the lab's finished welcome
  screen**, the whole sequence, captured on the emulator. Watch this first.
- [`docs/playground.mp4`](docs/playground.mp4) — this starter running on the emulator:
  Slide, Pop, Fade, Rise, then Play all.

Read `COMPONENTS.md` before you start: it defines every API on this screen, and its
*Which animation drives which element* section walks through both pictures above.
