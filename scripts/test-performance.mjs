import test from "node:test";
import assert from "node:assert/strict";
import { fixture, range } from "../performance/fixture.mjs";

const request = value => new Request("https://example.org/a.mp3", {headers:{Range:value}});
const data = async response => [...new Uint8Array(await response.arrayBuffer())];

test("presets prime only the final pair and scroll tracking detaches at 75%", () => {
  const ui = fixture();
  ui.select();
  assert.equal(ui.sources.length, 2);
  assert.equal(ui.sources.at(-1), "assets/audio/young_blunt/shoushou.mp3");
  for (const depth of [0, 250, 250, 100, 750]) ui.scroll(depth);
  const reads = ui.layout();
  for (let i=0; i<10000; i++) ui.scroll(i%1001);
  assert.equal(ui.layout(), reads);
  assert.deepEqual(ui.events.filter(e=>e[1]==="scroll_depth").map(e=>e[2].percent_scrolled), [25,50,75]);
});

test("ranges, suffixes, clamping and unsatisfiable ranges preserve original bytes", async () => {
  for (const headers of [
    {"Content-Length":"4"}, {}, {"Content-Length":"200000","Content-Encoding":"gzip"}
  ]) {
    for (const [header, bytes, contentRange] of [
      ["0-", [10,11,12,13], "0-3"], ["0-1",[10,11],"0-1"],
      ["1-2",[11,12],"1-2"], ["2-9",[12,13],"2-3"], ["-3",[11,12,13],"1-3"],
      ["-99",[10,11,12,13],"0-3"], ["4-",[],"*"], ["3-1",[],"*"], ["-0",[],"*"]
    ]) {
      const original = new Response(new Uint8Array([10,11,12,13]),{headers});
      const response = await range(request("bytes="+header),original);
      assert.equal(response.status, bytes.length ? 206 : 416);
      assert.equal(response.headers.get("Content-Range"), "bytes "+contentRange+"/4");
      assert.equal(response.headers.get("Content-Length"), String(bytes.length));
      assert.equal(response.headers.has("Content-Encoding"), false);
      assert.deepEqual(await data(response), bytes);
    }
  }
  const invalid = new Response("abc");
  assert.equal(await range(request("bytes=2-3,5-6"),invalid), invalid);
});

test("prefix reads span chunks and cancel, and large full playback streams without pre-reading", async () => {
  let pulls=0, cancels=0;
  const audio = () => new ReadableStream({
    pull(controller) {controller.enqueue(Uint8Array.of(++pulls));},
    cancel(){cancels++;}
  }, {highWaterMark:0});
  const headers = {"Content-Length":"65536"};
  const first = audio();
  const probe = await range(request("bytes=0-1"), new Response(first,{headers}));
  assert.deepEqual(await data(probe),[1,2]);
  assert.equal(pulls, 2);
  assert.equal(cancels, 1);
  assert.equal(first.locked, false);
  const stream = audio();
  const all = await range(request("bytes=0-"), new Response(stream,{headers}));
  assert.equal(all.body, stream);
  assert.equal(pulls, 2);
  await all.body.cancel();
  assert.equal(cancels, 2);
  const short = new Response(new Uint8Array([0]),{headers});
  await assert.rejects(range(request("bytes=0-1"),short), /Incomplete audio/);
  assert.equal(short.body.locked,false);
});

test("a short seek skips whole chunks, cancels the tail and releases the reader", async () => {
  for (const start of [0, 1, 4095, 4096, 4097, 8191, 16384, 31999]) {
    const chunk = 4096;
    let pulled = 0, cancelled = 0;
    const body = new ReadableStream({
      pull(controller) {
        const bytes = Uint8Array.from({length: chunk}, (_, i) => (pulled + i) % 251);
        pulled += chunk;
        controller.enqueue(bytes);
        if (pulled === 131072) controller.close();
      },
      cancel() { cancelled++; }
    }, {highWaterMark: 0});
    const input = new Response(body, {headers: {"Content-Length": "131072"}});
    const end = start + 4097;
    const result = await range({headers:new Headers({Range: "bytes=" + start + "-" + end})}, input);
    assert.equal(result.status, 206);
    assert.equal(result.headers.get("Content-Range"), "bytes " + start + "-" + end + "/131072");
    const expected = Uint8Array.from({length: end - start + 1}, (_, i) => (start + i) % 251);
    assert.deepEqual(new Uint8Array(await result.arrayBuffer()), expected);
    assert.equal(pulled, Math.ceil((end + 1) / chunk) * chunk);
    assert.equal(cancelled, 1);
    assert.equal(body.locked, false);
  }
});

test("a truncated cached recording fails before returning an incomplete byte window", async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(Uint8Array.of(1,2,3));
      controller.close();
    }
  });
  const response = new Response(body, {headers: {"Content-Length":"65536"}});
  await assert.rejects(range({headers:new Headers({Range:"bytes=2-7"})}, response), TypeError);
  assert.equal(body.locked, false);
});
