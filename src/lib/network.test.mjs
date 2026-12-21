import test from "node:test";
import assert from "node:assert/strict";
import { searchCitationMap } from "./citation-map.mjs";
test("network starts connected and preserves citations to later additions", async () => {
  const work = {
    id: "W1",
    title: "A",
    referenced_works: ["W2", "W3", "W4", "W5", "W6", "W7"],
  };
  const fetchImpl = async (u) =>
    Response.json(
      u.pathname === "/works"
        ? { results: [work, { id: "W8", title: "B" }] }
        : { id: u.pathname.split("/").pop(), title: "Reference" },
    );
  const g = await searchCitationMap({
    query: "trial",
    mode: "network",
    fetchImpl,
  });
  assert.equal(g.nodes.length, 6);
  assert.equal(g.edges.length, 5);
  assert.deepEqual(g.primaryIds, ["W1"]);
  assert.ok(g.nodes[0].references.includes("W7"));
  const candidates = await searchCitationMap({
    query: "trial",
    mode: "pick",
    fetchImpl,
  });
  assert.equal(candidates.nodes.length, 2);
  assert.equal(candidates.edges.length, 0);
});
test("reference expansion skips papers already displayed", async () => {
  const { expandCitationMap } = await import("./citation-map.mjs");
  const fetchImpl = async (url) =>
    Response.json({
      id: url.pathname.split("/").pop(),
      title: "Record",
      referenced_works: ["W2", "W3", "W4"],
    });
  const result = await expandCitationMap({
    id: "W1",
    exclude: ["W2", "W3"],
    fetchImpl,
  });
  assert.deepEqual(
    result.nodes.map((n) => n.id),
    ["W1", "W4"],
  );
});
