import test from "node:test";
import assert from "node:assert/strict";
import { normalizeDocuments, normalizeInput, validateResult, decideWithGroq } from "../lib/context-war.js";

const docs = normalizeDocuments([
  { id: "D1", text: "Final policy: Nexa requires CGPA at least 7.0" },
  { id: "D3", text: "CGPA 7.2" },
  { id: "D5", text: "No backlogs" }
]);

test("accepts the demo evidence set", () => {
  assert.deepEqual(
    validateResult('{"decision":"eligible","evidence":["D1","D3","D5"]}', docs),
    { decision: "eligible", evidence: ["D1", "D3", "D5"] }
  );
});

test("cleans duplicate, unknown and extra evidence instead of failing", () => {
  assert.deepEqual(
    validateResult({ decision: "eligible", evidence: ["D1", "D1", "D9", "D3"] }, docs),
    { decision: "eligible", evidence: ["D1", "D3"] }
  );
  assert.throws(() => validateResult({ decision: "eligible", evidence: ["D9"] }, docs));
});

test("accepts records/docs/map/string packet input shapes", () => {
  assert.equal(normalizeInput({ question: "Q?", records: [{ record_id: "D1", content: "Final policy" }] }).documents[0].id, "D1");
  assert.equal(normalizeInput({ query: "Q?", documents: { D1: "Final policy", D2: "Draft" } }).documents.length, 2);
  const packet = normalizeInput({ question: "Q?", documents: "[D1] Final policy\nD3: CGPA 7.2" });
  assert.deepEqual(packet.documents.map((d) => d.id), ["D1", "D3"]);
  const meta = normalizeInput({ case: { question: "Q?", documents: [{ id: "D1", type: "final_policy", cgpa_min: 7.0 }] } });
  assert.match(meta.documents[0].text, /final_policy/);
  assert.match(meta.documents[0].text, /7/);
});

test("model failure still returns a valid response, never an error", async () => {
  process.env.GROQ_API_KEY = "test-key";
  const failingFetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
  const result = await decideWithGroq({ question: "Q?", documents: docs }, failingFetch);
  assert.deepEqual(result, { decision: "insufficient_info", evidence: ["D1"] });
  delete process.env.GROQ_API_KEY;
});

test("mock model answer is validated and returned", async () => {
  process.env.GROQ_API_KEY = "test-key";
  const okFetch = async () => ({
    ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: '{"decision":"eligible","evidence":["D1","D3","D5"]}' } }] })
  });
  const result = await decideWithGroq({ question: "Q?", documents: docs }, okFetch);
  assert.deepEqual(result, { decision: "eligible", evidence: ["D1", "D3", "D5"] });
  delete process.env.GROQ_API_KEY;
});
