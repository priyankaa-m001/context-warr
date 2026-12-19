import test from "node:test";
import assert from "node:assert/strict";
import { normalizeDocuments, validateResult } from "../lib/context-war.js";

const docs = normalizeDocuments([
  { id: "D1", text: "Final policy" },
  { id: "D3", text: "CGPA 7.2" },
  { id: "D5", text: "No backlogs" }
]);

test("accepts the demo evidence set", () => {
  assert.deepEqual(
    validateResult('{"decision":"eligible","evidence":["D1","D3","D5"]}', docs),
    { decision: "eligible", evidence: ["D1", "D3", "D5"] }
  );
});

test("rejects unknown and duplicate IDs", () => {
  assert.throws(() => validateResult({ decision: "eligible", evidence: ["D9"] }, docs));
  assert.throws(() => validateResult({ decision: "eligible", evidence: ["D1", "D1"] }, docs));
});
