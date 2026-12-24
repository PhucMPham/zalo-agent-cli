import { test } from "node:test";
import assert from "node:assert/strict";
import { pickMissed, forgetOld } from "./missed-messages.js";

const msg = (msgId, ts) => ({ threadId: "t", data: { msgId, ts: String(ts) } });

test("a page of old messages gives only the ones not emitted yet, inside the window, oldest first", () => {
    const seen = new Map([["live", 5000]]);
    const page = [msg("c", 7000), msg("live", 5000), msg("a", 4000), msg("old", 900), msg("", 6000), { data: {} }];
    assert.deepEqual(
        pickMissed(page, seen, 1000).map((m) => m.data.msgId),
        ["a", "c"],
    );
    // The same page again (the next poll): nothing is emitted twice.
    assert.deepEqual(pickMissed(page, seen, 1000), []);
    assert.deepEqual(pickMissed(undefined, seen, 0), []);
});

test("old ids are forgotten", () => {
    const seen = new Map([
        ["a", 100],
        ["b", 300],
    ]);
    forgetOld(seen, 200);
    assert.deepEqual([...seen.keys()], ["b"]);
});
