/**
 * Which messages of a page of old messages the listener has not emitted yet.
 * A page comes from zca-js `listener.requestOldMessages`: it is the account's newest messages of one thread type,
 * across all threads. `seen` maps msgId to the message's time and is updated here.
 */

/** A message's time in ms (Zalo sends `ts` as a string of ms); 0 when it has none. */
export function messageTime(msg) {
    return Number(msg?.data?.ts) || 0;
}

/**
 * @param {object[]} messages - zca-js Message objects
 * @param {Map<string, number>} seen - msgId -> time, of every message already emitted
 * @param {number} sinceMs - older messages are left out
 * @returns {object[]} the missed ones, oldest first
 */
export function pickMissed(messages, seen, sinceMs) {
    const missed = [];
    for (const msg of messages || []) {
        const id = msg?.data?.msgId;
        const at = messageTime(msg);
        if (!id || !at || at < sinceMs || seen.has(String(id))) continue;
        seen.set(String(id), at);
        missed.push(msg);
    }
    return missed.sort((a, b) => messageTime(a) - messageTime(b));
}

/** Forget messages older than `beforeMs`, so `seen` stays small in a listener that runs for weeks. */
export function forgetOld(seen, beforeMs) {
    for (const [id, at] of seen) if (at < beforeMs) seen.delete(id);
}
