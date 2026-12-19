/**
 * SHARED TEST CASES - Lab 05, the Welcome animation and photos on posts
 *
 * These are the tests you can see and run as often as you like. They grade what
 * the app DOES: the whole app is rendered, your own navigator runs inside it,
 * and every case is a press or a piece of typing on the screen showing at the
 * time.
 *
 * Two things are fixed, and nothing else is:
 *
 *   1. `App.js` (or `App.jsx`) somewhere under `src/` - the component
 *      `index.js` registers, and so the only file React Native itself names.
 *   2. The `testID`s the handout prints.
 *
 * The animation is the one thing graded differently, and here is why. Every
 * animation in this lab hands over to the **native driver**, and a test has no
 * native side: the values are sent away and the JS tree never sees them move.
 * So the animation is graded in the only two places it shows from the outside -
 * the state the screen is in the moment it mounts, and the calls the app makes -
 * and nowhere else. Nothing here judges what the motion looks like; do that
 * with your eyes on the emulator.
 */
import path from 'path';
import fs from 'fs';
import React from 'react';
import { Animated } from 'react-native';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';

// ---------------------------------------------------------------------------
// The phone's storage, in memory. Keys and values stay strings, exactly as the
// real AsyncStorage stores them, so a missing JSON.stringify still fails the way
// it would on a phone. Nothing below reads a key by name.
// ---------------------------------------------------------------------------
jest.mock(
  '@react-native-async-storage/async-storage',
  () => {
    const store = new Map();
    return {
      __esModule: true,
      default: {
        __store: store,
        getItem: async (key) => (store.has(key) ? store.get(key) : null),
        setItem: async (key, value) => {
          store.set(key, String(value));
        },
        removeItem: async (key) => {
          store.delete(key);
        },
        clear: async () => {
          store.clear();
        },
        getAllKeys: async () => Array.from(store.keys()),
        multiGet: async (keys) => keys.map((k) => [k, store.has(k) ? store.get(k) : null]),
      },
    };
  },
  { virtual: true },
);

// The safe area needs a real window to measure; a test has none, and the real
// provider renders nothing until it has one.
jest.mock(
  'react-native-safe-area-context',
  () => {
    const R = require('react');
    const { View: V } = require('react-native');
    const P = ({ children, style }) => R.createElement(V, { style }, children);
    return {
      __esModule: true,
      SafeAreaProvider: P,
      SafeAreaView: P,
      SafeAreaInsetsContext: R.createContext({ top: 0, bottom: 0, left: 0, right: 0 }),
      useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
      useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
      initialWindowMetrics: {
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      },
    };
  },
  { virtual: true },
);

// The gallery opens a system screen, which a test cannot do. Each case says what
// the person picking a photo did: chose one, backed out, or hit an error.
jest.mock(
  'react-native-image-picker',
  () => ({ __esModule: true, launchImageLibrary: jest.fn() }),
  { virtual: true },
);

const AsyncStorage = require('@react-native-async-storage/async-storage').default;
const { launchImageLibrary } = require('react-native-image-picker');

const PHOTO = { uri: 'content://media/external/images/media/42', fileName: 'desk.jpg' };

const findApp = () => {
  const stack = [path.join(__dirname, '..', 'src')];
  const hits = [];
  while (stack.length > 0) {
    const dir = stack.pop();
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      continue;
    }
    entries.forEach((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') stack.push(full);
      } else if (entry.name === 'App.js' || entry.name === 'App.jsx') {
        hits.push(full);
      }
    });
  }
  if (hits.length === 0) throw new Error('could not find App.js anywhere under src/');
  hits.sort((a, b) => a.split(path.sep).length - b.split(path.sep).length);
  // eslint-disable-next-line global-require, import/no-dynamic-require
  const mod = require(hits[0]);
  return mod.default || mod;
};

let app = null;

const launch = async () => {
  const App = findApp();
  app = await render(<App />);
  await waitFor(() =>
    expect(
      screen.queryByTestId('welcome-login') !== null || screen.queryByTestId('feed-input') !== null,
    ).toBe(true),
  );
  return app;
};

// Kills the app and opens it again. The storage survives, nothing else does.
// The unmount is awaited: on this testing library the renders are async, and a
// second render started before the first has come down leaves React with
// overlapping act() scopes and breaks every later case in the file.
const relaunch = async () => {
  if (app) await app.unmount();
  app = null;
  return launch();
};

const tap = async (testID) => {
  await fireEvent.press(screen.getByTestId(testID));
};
const type = async (testID, text) => {
  await fireEvent.changeText(screen.getByTestId(testID), text);
};

// Flattens whatever a style prop is - object, array, nested array - into one
// object, so a case can read a value without caring how it was written.
const styleOf = (node) => {
  const s = node.props.style;
  if (!s) return {};
  return (Array.isArray(s) ? s.flat(9) : [s]).filter(Boolean).reduce((a, o) => ({ ...a, ...o }), {});
};

const transformOf = (node, key) => {
  const t = styleOf(node).transform;
  if (!Array.isArray(t)) return undefined;
  const hit = t.find((entry) => entry && key in entry);
  return hit ? hit[key] : undefined;
};

// Everything actually drawn, walked off the rendered tree. Only host elements
// appear here - View, Text, Image - so nothing below depends on which component
// a student wrapped them in.
const drawn = () => {
  const out = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    out.push(node);
    (node.children || []).forEach(walk);
  };
  const json = screen.toJSON();
  (Array.isArray(json) ? json : [json]).forEach(walk);
  return out;
};

const flatten = (s) => {
  if (!s) return {};
  return (Array.isArray(s) ? s.flat(9) : [s]).filter(Boolean).reduce((a, o) => ({ ...a, ...o }), {});
};

// Every style on screen, flattened. Used to find the two wrappers the handout
// describes but gives no testID to: the block around the words, and the row
// around the buttons.
const allStyles = () => drawn().map((n) => flatten(n.props && n.props.style));

// Every picture on screen, wherever it sits.
const imageUris = () =>
  drawn()
    .filter((n) => n.type === 'Image')
    .map((n) => (n.props && n.props.source && n.props.source.uri) || null)
    .filter(Boolean);

// Every picture drawn **inside a post card**, which is the only place that
// counts: the composer's own preview is on screen too, and a submission that
// never clears it would otherwise look like it had rendered the post.
// A card is any node carrying a `post-...` testID, which Assignment 4 fixed.
const postImageUris = () => {
  const uris = [];
  const collect = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'Image' && node.props && node.props.source && node.props.source.uri) {
      uris.push(node.props.source.uri);
    }
    (node.children || []).forEach(collect);
  };
  drawn()
    .filter((n) => n.props && typeof n.props.testID === 'string' && /^post-/.test(n.props.testID))
    .forEach(collect);
  return uris;
};

const signUpAndReachFeed = async (email = 'ali@mail.com', password = 'secret1') => {
  await tap('welcome-register');
  await screen.findByTestId('signup-submit');
  await type('signup-email', email);
  await type('signup-password', password);
  await type('signup-confirm', password);
  await tap('signup-submit');
  await screen.findByTestId('feed-input');
};

beforeEach(async () => {
  await AsyncStorage.clear();
  launchImageLibrary.mockReset();
  launchImageLibrary.mockResolvedValue({ didCancel: true });
});

afterEach(async () => {
  if (app) await app.unmount();
  app = null;
  jest.restoreAllMocks();
});

describe('environment', () => {
  it('finds App.js under src/ and renders it', async () => {
    await launch();
    expect(
      screen.queryByTestId('welcome-login') || screen.queryByTestId('feed-input'),
    ).not.toBeNull();
  });
});

describe('W1 the Welcome screen starts hidden, not finished', () => {
  it('the cover begins off to the left and at no size at all', async () => {
    await launch();
    expect(transformOf(screen.getByTestId('welcome-cover-chair'), 'translateX')).toBe(-220);
    expect(transformOf(screen.getByTestId('welcome-cover-plant'), 'scale')).toBe(0);
  });

  it('the words and the buttons begin invisible, and the buttons begin lower', async () => {
    await launch();
    const styles = allStyles();
    expect(styles.filter((s) => s.opacity === 0).length).toBeGreaterThanOrEqual(2);
    const risen = styles.some(
      (s) =>
        Array.isArray(s.transform) &&
        s.transform.some((t) => t && t.translateY === 24),
    );
    expect(risen).toBe(true);
  });
});

describe('W2 one sequence drives the whole introduction', () => {
  it('a single Animated.sequence of four steps is started on mount', async () => {
    const sequence = jest.spyOn(Animated, 'sequence');
    await launch();
    expect(sequence).toHaveBeenCalledTimes(1);
    expect(sequence.mock.calls[0][0]).toHaveLength(4);
  });

  it('two of the four move together in one Animated.parallel', async () => {
    const parallel = jest.spyOn(Animated, 'parallel');
    await launch();
    expect(parallel).toHaveBeenCalledTimes(1);
    expect(parallel.mock.calls[0][0]).toHaveLength(2);
  });
});

describe('P1 the gallery', () => {
  it('Add photo opens the gallery, for one photo and no video', async () => {
    await launch();
    await signUpAndReachFeed();
    await tap('feed-pick-media');
    expect(launchImageLibrary).toHaveBeenCalledTimes(1);
    expect(launchImageLibrary).toHaveBeenCalledWith(
      expect.objectContaining({ mediaType: 'photo', selectionLimit: 1 }),
    );
  });

  it('backing out of the gallery leaves the composer as it was', async () => {
    await launch();
    await signUpAndReachFeed();
    launchImageLibrary.mockResolvedValue({ didCancel: true });
    await tap('feed-pick-media');
    await tap('feed-post');
    // nothing was chosen and nothing was typed, so nothing was posted
    expect(screen.queryByTestId('feed-empty')).not.toBeNull();
  });
});

describe('P2 posting a photo', () => {
  it('a photo and a caption make a post whose card shows the picture', async () => {
    await launch();
    await signUpAndReachFeed();
    launchImageLibrary.mockResolvedValue({ assets: [PHOTO] });
    await tap('feed-pick-media');
    await type('feed-input', 'Desk setup for week 5');
    await tap('feed-post');
    await waitFor(() => expect(screen.queryByText('Desk setup for week 5')).not.toBeNull());
    expect(postImageUris()).toContain(PHOTO.uri);
  });

  it('a photo on its own is a post, with no text at all', async () => {
    await launch();
    await signUpAndReachFeed();
    launchImageLibrary.mockResolvedValue({ assets: [PHOTO] });
    await tap('feed-pick-media');
    await tap('feed-post');
    await waitFor(() => expect(postImageUris()).toContain(PHOTO.uri));
    expect(screen.queryByTestId('feed-empty')).toBeNull();
  });
});
