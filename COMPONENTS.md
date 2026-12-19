# Components — Lab 05 starter (Animation Playground)

Nothing on this screen is a new *component*. What is new is a second way of changing what is
on screen: until now, every change went through `useState` and a re-render. An animation
does not. It hands a number to the animation system and lets it drive that number sixty
times a second without React re-rendering anything.

| New here | What it is |
|---|---|
| `Animated.Value` | a number the animation system owns, not React |
| `useRef` | keeps the same object across re-renders — where an `Animated.Value` has to live |
| `Animated.View` | the only kind of `View` that can read an `Animated.Value` |
| `Animated.timing` | A to B over a fixed time |
| `Animated.spring` | A to B by physics — no duration at all |
| `Animated.parallel` | several animations that start together |
| `Animated.sequence` | several animations, each waiting for the one before |
| `Easing` | the shape of a timing — fast-then-slow, and so on |
| `useNativeDriver` | hands the animation to the OS so a busy JS thread cannot stutter it |
| `.setValue()` | jump a value, with no animation |
| `.start(callback)` | run it, and optionally be told when it finished |
| `transform: [...]` | how `translateX` / `translateY` / `scale` are applied to a view |
| `launchImageLibrary` | opens the phone's own gallery; **already installed in this starter** |

Carried forward, already defined: `View`, `Text`, `Pressable`, `StyleSheet`, `SafeAreaView`,
`useState`, props and default exports (Labs 01–04).

**Every example below is deliberately not this screen's own code.** Other names, other
numbers. Read the pattern, then read `src/App.js` and see where it was used.

---

## `Animated.Value` — a number React does not own *(new)*

```js
import { Animated } from 'react-native';

const size = new Animated.Value(40);   // starts at 40
```

It looks like a number but it is an object. You never read it with `size + 10`, and you never
set it with `size = 50`. Only the animation system moves it — and because React is not
involved, nothing re-renders while it moves. That is exactly why animation is smooth and
`setState` sixty times a second is not.

## `useRef` — so the value survives a re-render *(new here)*

```js
import React, { useRef } from 'react';

const size = useRef(new Animated.Value(40)).current;
```

Written as `const size = new Animated.Value(40)`, a brand-new value is built on **every**
re-render, and a half-finished animation is thrown away with it — the thing on screen jumps
back. `useRef` holds one object for the life of the component; `.current` is the object it is
holding.

> `useRef` is not only for animation. Any time you need something to persist across renders
> *without* causing one, it is the hook for the job.

## `Animated.View` — the only view that can read one *(new)*

```js
<Animated.View style={{ opacity: glow, transform: [{ scale: size }] }} />
```

A plain `<View>` cannot: give it an `Animated.Value` and you get an error or a frozen view.
`Animated` has its own versions of the views you already know — `Animated.View`,
`Animated.Text`, `Animated.Image`, `Animated.ScrollView`.

Styles split in two:

| Style | Allowed in an animation |
|---|---|
| `opacity`, `transform` (`translateX`, `translateY`, `scale`, `rotate`) | yes, and on the native driver |
| `width`, `height`, `margin`, `backgroundColor` | only with `useNativeDriver: false`, and they are slower |

Prefer the first row. A card that grows should `scale`, not animate its `width`.

## `Animated.timing` — A to B over a fixed time *(new)*

```js
Animated.timing(glow, {
  toValue: 1,          // where it ends
  duration: 300,       // how long it takes, in ms
  easing: Easing.inOut(Easing.ease),
  useNativeDriver: true,
}).start();            // nothing happens until .start()
```

Four things matter: where it goes, how long it takes, what shape it takes, and who drives it.
**It does not run until `.start()`** — building the animation and running it are two steps.

## `Easing` — the shape of the run *(new)*

Without easing a timing runs at a dead constant speed, which reads as mechanical. Easing
makes it start or stop gently.

| Written | Feels like |
|---|---|
| `Easing.linear` | constant — a machine |
| `Easing.out(Easing.quad)` | quick off the mark, gentle landing |
| `Easing.out(Easing.cubic)` | the same, more pronounced |
| `Easing.in(Easing.quad)` | slow start, fast finish |
| `Easing.inOut(Easing.ease)` | gentle at both ends |

`Easing.out(X)` means "apply X backwards" — the sharp part at the start, the soft part at the
end. Things arriving on screen almost always want an `out`.

## `Animated.spring` — physics instead of a stopwatch *(new)*

```js
Animated.spring(size, {
  toValue: 1,
  friction: 5,    // resistance: higher = less wobble
  tension: 80,    // pull: higher = faster
  useNativeDriver: true,
}).start();
```

There is **no `duration` and no `easing`** — a spring settles when the physics says so. Use it
for anything that should feel springy: something popping into view, a button answering a
press. Low friction (3–4) wobbles visibly; high friction (8+) barely overshoots.

## `Animated.parallel` — together *(new)*

```js
Animated.parallel([
  Animated.timing(glow, { toValue: 1, duration: 250, useNativeDriver: true }),
  Animated.timing(drop, { toValue: 0, duration: 250, useNativeDriver: true }),
]).start();
```

All of them start at the same moment and overlap. Two values, one movement — fading in
*while* rising is one gesture to the eye, not two.

## `Animated.sequence` — one after another *(new)*

```js
Animated.sequence([
  Animated.timing(glow, { toValue: 1, duration: 250, useNativeDriver: true }),
  Animated.spring(size, { toValue: 1, friction: 5, useNativeDriver: true }),
]).start();
```

Each step waits for the one before it to finish. `parallel` and `sequence` nest freely — a
sequence whose last step is a parallel is how most intro animations are built, and it is what
**Play all** on this screen does.

## `useNativeDriver` — who drives the animation *(new)*

`true` hands the whole animation to the OS before it starts: it then runs on the UI thread and
keeps running smoothly even while your JavaScript is busy. The price is that only `opacity`
and `transform` can be animated that way. Use `true` wherever you can.

## `.setValue()` and `.start(callback)` *(new)*

```js
glow.setValue(0);                              // jump, no animation
Animated.timing(glow, { ... }).start(() => {   // run, then tell me
  console.log('done');
});
```

`setValue` is how you put something back at its starting point before replaying it — every
button on this screen calls it first, which is why you can press **Slide** twice in a row and
see it slide twice. The callback passed to `.start()` fires when the animation finishes (it
receives `{ finished: true }`, or `false` if something interrupted it).

## `transform` — the order matters *(new here)*

```js
<Animated.View style={{ transform: [{ translateX: slide }, { scale: size }] }} />
```

`transform` is an **array**, applied in order. Translating then scaling is not the same as
scaling then translating — the second one scales the distance you moved as well. Keep the
translates first unless you want that.

---

## Which animation drives which element

### In the lab you are about to build

Lab 5's welcome screen runs four animations, one per element, in order. The highlight colour
tells you which call owns which part of the screen:

![Which animation drives which element in Lab 5](docs/which-animation-where.png)

Two of the four are `Animated.Image` rather than `Animated.View` — the chair and the plant are
pictures, and pictures animate exactly the same way. The other two wrap a *group*: one
`Animated.View` around the headline **and** the subtitle, so both fade as one; another around
**both** buttons, so the pair rises together. That is the usual trick — wrap the group, animate
once, rather than animating each child.

The order is what makes it read as one introduction rather than four twitches: chair slides in,
plant pops, text fades up, buttons rise and fade — `Animated.sequence` with an
`Animated.parallel` as its last step.

### In this starter

Here there is only ever **one box**, and each button drives it with a different call, so you can
watch the four in isolation before you meet them tangled together:

![Each button and what it does to the box](docs/playground-buttons.png)

Same four calls as the lab, different numbers. **Play all** chains them with
`Animated.sequence`, exactly as the lab's welcome screen does.

### Watch them run

Two screen recordings, both taken from the emulator:

| File | What it shows |
|---|---|
| [`docs/welcome-animation.mp4`](docs/welcome-animation.mp4) | the lab's finished welcome screen — the whole sequence, on the emulator |
| [`docs/playground.mp4`](docs/playground.mp4) | this starter — Slide, Pop, Fade, Rise, then Play all |

Watch the first one a few times before you write any code. Which element moves first? Which one
overshoots and settles — and which call is that? When do two things move at once? Then press
**Play all** in the starter and watch the same four happen to one box.

---

## `react-native-image-picker` — already installed *(new)*

The lab asks a post to carry a photo. The library that opens the phone's gallery is **already in
this starter**: it is in `package.json`, it is in the lockfile, and the two Android permissions it
needs are already in `android/app/src/main/AndroidManifest.xml`. You run `npm install` once, like
any other dependency, and then you import it. There is nothing to link by hand and no native file
to edit.

```js
import { launchImageLibrary } from 'react-native-image-picker';
```

### Calling it

It is `async`: it opens the gallery, waits for the person to choose, and resolves with what
happened.

```js
const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
```

| option | what it does |
|---|---|
| `mediaType: 'photo'` | photos only, no video |
| `selectionLimit: 1` | one photo at a time (`0` would mean "as many as you like") |

### Three things can come back, and you must handle all three

```js
if (result.didCancel) return;              // they backed out: change nothing
if (result.errorCode) return;              // something went wrong: change nothing
const asset = result.assets?.[0];          // the photo itself
if (!asset) return;
console.log(asset.uri, asset.fileName);    // what you keep
```

**`didCancel` is not an error.** Someone opening the gallery and changing their mind is normal, and
the screen should look exactly as it did before. The same goes for `errorCode`. Only the third case
changes anything.

`assets` is an **array** even when you asked for one photo, which is why it is `assets[0]`.

### What to keep, and what not to

Keep `uri` and `fileName`. The `uri` is the phone's own `content://` path to a file that already
exists on the device, so you are storing a **pointer, not a copy**: it is short, it saves to
`AsyncStorage` happily, and `<Image source={{ uri }} />` renders it directly.

> The flip side, worth knowing before it confuses you: that `uri` only means anything **on the
> device that picked it**. Clear the emulator's data, or open the same saved post on another phone,
> and the picture is gone while the post remains. For this lab that is fine. A real app uploads the
> file somewhere and saves the URL it gets back.

---

## Where to go next

Open `src/App.js`. Every button is five lines long, and each one is a `setValue` followed by
one of the calls above. Change a number — `POP_TENSION`, `FADE_MS`, the easing on the
slide — save, and the app reloads with the new motion. That is the fastest way to build a
feel for what each knob actually does.
