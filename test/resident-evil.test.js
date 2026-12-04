const assert = require("node:assert/strict");
const test = require("node:test");
const fixture = require("./fixtures/resident-evil-steam.json");
const { createBackgroundHarness } = require("./background-harness");

function residentHarness({ owned = [304240, 339340, 952060, 21690, 221040, 1196590], overrides = {}, titleCache = {} } = {}) {
  const calls = [];
  const h = createBackgroundHarness({
    initialStorage: { titleCache, snapshot: { ownedAppIds: owned, wishlistAppIds: [], fetchedAt: Date.now(), isLoggedIn: true } },
    fetch: async (url, options) => {
      calls.push({ url, options });
      const parsed = new URL(url);
      assert.equal(options.credentials, "omit");
      if (parsed.pathname === "/api/storesearch/") {
        const term = parsed.searchParams.get("term");
        const key = Object.keys(fixture.searches).find(key => key.toLowerCase() === term.toLowerCase());
        assert.ok(key !== undefined || term in overrides, `unexpected search: ${term}`);
        return { ok: true, json: async () => ({ items: overrides[term] || fixture.searches[key] }) };
      }
      if (parsed.pathname === "/api/appdetails") {
        const id = parsed.searchParams.get("appids");
        return { ok: true, json: async () => ({ [id]: { success: true, data: fixture.details[id] } }) };
      }
      throw new Error(`Unexpected request: ${url}`);
    }
  });
  return { h, calls, analyze: titles => h.sendFromContent({ type: "ANALYZE_BUNDLE", items: titles.map(title => ({ title, type: "game" })) }) };
}

test("matches all nine current Resident Evil bundle titles against a sample six-game library", async () => {
  const { analyze, calls } = residentHarness();
  const result = await analyze(fixture.titles);
  assert.deepEqual(Array.from(result.items, i => i.match.appId), ["339340", "304240", "883710", "952060", "254700", "21690", "221040", "418370", "1196590"]);
  assert.deepEqual(Array.from(result.items, i => i.state), ["owned", "owned", "available", "owned", "available", "owned", "owned", "available", "owned"]);
  assert.deepEqual(Array.from(result.items, i => i.match.baseGameOnly), [false, false, false, false, false, true, true, true, true]);
  const requestCount = calls.length;
  const cached = await analyze(fixture.titles);
  assert.equal(calls.length, requestCount, "new matches are reused without repeating Steam requests");
  assert.equal(cached.items[8].match.baseGameOnly, true, "edition scope survives cache sanitization");
});

test("version 7 misses and the cached Village demo are replaced automatically", async () => {
  const { analyze, h } = residentHarness({ titleCache: {
    "resident evil 0 hd remaster": { appId: null, steamName: null, confidence: 0, fetchedAt: Date.now(), version: 7 },
    "resident evil village gold edition": { appId: "2062120", steamName: "Resident Evil Village Gold Edition Gameplay Demo", confidence: 0.88, fetchedAt: Date.now(), version: 7 }
  } });
  const result = await analyze([fixture.titles[0], fixture.titles[8]]);
  assert.deepEqual(Array.from(result.items, i => i.state), ["owned", "owned"]);
  assert.equal(result.items[1].match.appId, "1196590");
  assert.equal(h.getStored().titleCache["resident evil village gold edition"].version, 9);
});

test("owning only demos or benchmark tools never marks the real games owned", async () => {
  const { analyze } = residentHarness({ owned: [2062120, 229950] });
  const result = await analyze([fixture.titles[6], fixture.titles[8]]);
  assert.deepEqual(Array.from(result.items, i => i.state), ["available", "available"]);
});

test("fallbacks refuse the remake, a numbered sequel, and partial title guesses", async () => {
  for (const [title, term, candidate] of [
    [fixture.titles[4], "Resident Evil 4 (2005)", { id: 2050650, name: "Resident Evil 4", type: "app" }],
    [fixture.titles[1], "Resident Evil", { id: 339340, name: "Resident Evil 0", type: "app" }],
    [fixture.titles[8], "Resident Evil Village", { id: 2062120, name: "Resident Evil Village Gold Edition Gameplay Demo", type: "app" }]
  ]) {
    const { analyze } = residentHarness({ overrides: { [term]: [candidate] } });
    const result = await analyze([title]);
    assert.equal(result.items[0].state, "unmatched");
  }
});
