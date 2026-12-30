import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../assets/door/guide-1226.js', import.meta.url), 'utf8');

function player() {
  const frames = new Map(), sounds = [];
  let nextFrame = 0, writes = 0;
  function target() {
    const listeners = new Map();
    return {
      addEventListener(name, fn, opts) {
        listeners.set(name, {fn, once:opts?.once});
      },
      fire(name) {
        const listener = listeners.get(name);
        if (!listener) return;
        if (listener.once) listeners.delete(name);
        listener.fn();
      }
    };
  }
  const barCount = 31;
  function button(id) {
    const bars = Array.from({length:barCount}, () => {
      const bar = {past:false};
      bar.classList = {
        toggle(name, value) {
          assert.equal(name, 'past');
          writes++;
          bar.past = Boolean(value);
        },
        remove(name) { assert.equal(name, 'past'); bar.past = false; }
      };
      return bar;
    });
    return Object.assign(target(), {
      bars, dataset:{audio:id, label:id}, attrs:{}, disabled:true,
      setAttribute(name, value) { this.attrs[name] = value; },
      querySelectorAll(selector) {
        if (selector === '.wave rect') return bars;
        assert.equal(selector, 'rect.past');
        return bars.filter(bar => bar.past);
      },
      closest() { return null; }
    });
  }
  const buttons = [button('fixture-a'), button('fixture-b')];
  const toast = {textContent:''};
  const share = target();
  const document = Object.assign(target(), {
    body:{dataset:{ui:JSON.stringify({play:'Play',stop:'Stop',retry:'Retry'})}},
    querySelector(selector) {
      if (selector === '.toast') return toast;
      if (selector === '[data-share]') return share;
      return null;
    },
    querySelectorAll(selector) {
      assert.equal(selector, 'button[data-audio]');
      return buttons;
    },
    getElementById() { return null; }
  });
  const window = target();
  class Audio {
    constructor() {
      Object.assign(this, target(), {currentTime:0, duration:2, paused:false});
      sounds.push(this);
    }
    play() { return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  runInNewContext(source, {
    document, window, Audio, navigator:{},
    setTimeout:() => 1, clearTimeout:() => {},
    requestAnimationFrame(fn) { frames.set(++nextFrame, fn); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); }
  });
  function tick(time, duration) {
    const sound = sounds.at(-1);
    sound.currentTime = time;
    if (duration !== undefined) sound.duration = duration;
    assert.equal(frames.size, 1, 'exactly one scheduled frame');
    const [id, fn] = frames.entries().next().value;
    frames.delete(id);
    fn();
    // The original implementation's comparison is the behavioral oracle.
    assert.deepEqual(buttons.find(b => b.attrs['aria-pressed'] === 'true').bars.map(b => b.past),
      Array.from({length:barCount}, (_, i) => i < (sound.duration ? sound.currentTime / sound.duration : 0) * barCount));
  }
  return {buttons, sounds, frames, window, document, toast, tick, writes:() => writes};
}

test('waveform follows original strict boundary comparison, seeking and unavailable duration', () => {
  const p = player();
  p.buttons[0].fire('click');
  p.sounds[0].fire('playing');
  for (const [time, duration] of [
    [0, 2], [1/31*2, 2], [1/31*2 + 0.001, 2],
    [1.9, 2], [0.01, 2], [2, 2], [3, 2], [-1, 2],
    [0, 0], [1, NaN], [1, Infinity], [NaN, 2]
  ]) p.tick(time, duration);
  p.buttons[0].fire('click');
  assert(p.sounds[0].paused);
  assert.equal(p.frames.size, 0);
  assert(p.buttons[0].bars.every(bar => !bar.past));
  assert.equal(p.buttons[0].attrs['aria-label'], 'Play fixture-a');
});

test('interrupted clip cannot update its successor; hidden page and replay reset the waveform', () => {
  const p = player();
  const [first, second] = p.buttons;
  first.fire('click'); p.sounds[0].fire('playing'); p.tick(1, 2);
  second.fire('click');
  assert(p.sounds[0].paused);
  assert(first.bars.every(bar => !bar.past));
  assert.equal(p.frames.size, 0);
  p.sounds[1].fire('playing'); p.tick(1.5, 2);
  p.sounds[0].fire('ended'); p.sounds[0].fire('error');
  assert.equal(p.toast.textContent, '');
  assert.equal(second.attrs['aria-pressed'], 'true');
  p.tick(1.75, 2);
  p.document.hidden = true;
  p.document.fire('visibilitychange');
  assert(p.sounds[1].paused);
  assert.equal(p.frames.size, 0);
  assert(second.bars.every(bar => !bar.past));
  second.fire('click'); p.sounds[2].fire('playing'); p.tick(0.1, 2);
  p.window.fire('pagehide');
  assert.equal(p.frames.size, 0);
  assert(second.bars.every(bar => !bar.past));
});

test('monotonic playback paints each bar once instead of toggling every bar on every frame', () => {
  const p = player();
  p.buttons[0].fire('click');
  p.sounds[0].fire('playing');
  for (let i = 1; i <= 120; i++) p.tick(i / 60, 2);
  assert.equal(p.writes(), 31, '31 bars, 120 simulated animation frames plus first paint');
  // Seeking backward only clears bars whose state changes.
  p.tick(0, 2);
  assert.equal(p.writes(), 62);
  p.tick(0, 2);
  assert.equal(p.writes(), 62);
});
