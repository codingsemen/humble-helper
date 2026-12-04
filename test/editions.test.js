const assert = require("node:assert/strict");
const test = require("node:test");
const { createBackgroundHarness } = require("./background-harness");
const { HumbleSteamFilterShared: shared } = (() => {
  const context = {};
  new Function("globalThis", require("node:fs").readFileSync(require.resolve("../shared.js"), "utf8"))(context);
  return context;
})();

// Real storesearch and appdetails responses captured in December 2026. Steam
// sells "Frostpunk: Game of the Year Edition" as bundle 12261, so searching the
// edition name returns no apps at all.
const FROSTPUNK = "323190";
const FROSTPUNK_DLC = ["1125020", "1146960", "1147010", "966350", "1103840", "1606200", "2052430"];
const searches = {
  "Frostpunk: Game of the Year Edition": [],
  Frostpunk: [
    { id: 1601580, type: "app", name: "Frostpunk 2" },
    { id: 323190, type: "app", name: "Frostpunk" },
    { id: 3645160, type: "app", name: "Frostpunk: 1886" },
    { id: 1146960, type: "app", name: "Frostpunk: The Last Autumn" },
    { id: 1147010, type: "app", name: "Frostpunk: On The Edge" },
    { id: 1125020, type: "app", name: "Frostpunk: The Rifts" },
    { id: 966350, type: "app", name: "Frostpunk Original Soundtrack" }
  ]
};

function frostpunkHarness(owned) {
  const calls = [];
  const h = createBackgroundHarness({
    initialStorage: { snapshot: { ownedAppIds: owned, wishlistAppIds: [], fetchedAt: Date.now(), isLoggedIn: true } },
    fetch: async (url, options) => {
      calls.push(url);
      assert.equal(options.credentials, "omit");
      const parsed = new URL(url);
      if (parsed.pathname === "/api/storesearch/") {
        const term = parsed.searchParams.get("term");
        assert.ok(term in searches, `unexpected search: ${term}`);
        return { ok: true, json: async () => ({ total: searches[term].length, items: searches[term] }) };
      }
      if (parsed.pathname === "/api/appdetails" && parsed.searchParams.get("appids") === FROSTPUNK) {
        return { ok: true, json: async () => ({ [FROSTPUNK]: { success: true, data: {
          type: "game", name: "Frostpunk", steam_appid: 323190, dlc: FROSTPUNK_DLC.map(Number)
        } } }) };
      }
      throw new Error(`Unexpected request: ${url}`);
    }
  });
  return {
    calls,
    h,
    analyze: () => h.sendFromContent({ type: "ANALYZE_BUNDLE", items: [{ title: "Frostpunk: Game of the Year Edition", type: "game" }] })
  };
}

test("edition fallback strips Game of the Year and other suffixes after a separator", () => {
  for (const [title, base] of [
    ["Frostpunk: Game of the Year Edition", "Frostpunk"],
    ["Frostpunk: GOTY Edition", "Frostpunk"],
    ["The Witcher 3: Wild Hunt - Game of the Year Edition", "The Witcher 3: Wild Hunt"],
    ["Endzone 2: Deluxe Edition", "Endzone 2"],
    ["TerraTech: Prospector Edition", "TerraTech"],
    ["Deus Ex: Human Revolution - Director's Cut", "Deus Ex: Human Revolution"],
    ["Resident Evil 6 Complete", "Resident Evil 6"],
    ["Palworld Deluxe Edition", "Palworld"]
  ]) {
    assert.deepEqual({ ...shared.steamTitleFallback(title) }, { title: base, baseGameOnly: true }, title);
  }
  for (const title of ["Diplomacy is Not an Option", "Digital Edition", "Edition"]) {
    assert.equal(shared.steamTitleFallback(title), null, title);
  }
});

test("Frostpunk GOTY resolves to the base game, not Frostpunk 2, and reports add-on coverage", async () => {
  const { analyze } = frostpunkHarness([323190, 1125020]);
  const result = await analyze();
  const [item] = result.items;
  assert.equal(result.settings.dimOwned, true, "settings travel with the analysis");
  assert.equal(item.state, "owned");
  assert.equal(item.match.appId, FROSTPUNK);
  assert.equal(item.match.baseGameOnly, true);
  assert.equal(item.match.dlcOwned, 1);
  assert.equal(item.match.dlcTotal, FROSTPUNK_DLC.length);
});

test("owning the base game and every add-on counts as owning the edition", async () => {
  const { analyze } = frostpunkHarness([323190, ...FROSTPUNK_DLC.map(Number)]);
  const [item] = (await analyze()).items;
  assert.equal(item.state, "owned");
  assert.equal(item.match.baseGameOnly, false);
  assert.equal(item.match.dlcOwned, item.match.dlcTotal);
});

test("add-ons without the base game never mark the edition owned", async () => {
  const { analyze } = frostpunkHarness(FROSTPUNK_DLC.map(Number));
  const [item] = (await analyze()).items;
  assert.equal(item.state, "available");
});

test("edition add-on lists are cached and never expose library IDs", async () => {
  const { analyze, calls, h } = frostpunkHarness([323190]);
  await analyze();
  const requestCount = calls.length;
  const [item] = (await analyze()).items;
  assert.equal(calls.length, requestCount, "cached edition match is reused");
  assert.deepEqual(Array.from(h.getStored().titleCache["frostpunk game of the year edition"].dlcAppIds), FROSTPUNK_DLC);
  assert.equal("dlcAppIds" in item.match, false);
});
