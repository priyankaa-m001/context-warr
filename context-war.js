const DECISIONS = new Set(["eligible", "ineligible", "insufficient_info"]);

export function normalizeDocuments(documents) {
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new Error("documents must be a non-empty array");
  }
  return documents.map((doc, index) => {
    if (typeof doc === "string") return { id: `D${index + 1}`, text: doc };
    const id = String(doc.id || doc.document_id || doc.doc_id || `D${index + 1}`);
    const text = String(doc.text || doc.content || doc.body || "");
    if (!text.trim()) throw new Error(`document ${id} has no text`);
    return { id, text };
  });
}

export function validateResult(raw, documents) {
  let result = raw;
  if (typeof raw === "string") {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("model did not return JSON");
    result = JSON.parse(match[0]);
  }
  if (!DECISIONS.has(result.decision)) throw new Error("invalid decision");
  if (!Array.isArray(result.evidence)) throw new Error("evidence must be an array");
  const allowed = new Set(documents.map((d) => d.id));
  const evidence = result.evidence.map(String);
  if (evidence.length < 1 || evidence.length > 5) throw new Error("evidence must contain 1 to 5 IDs");
  if (new Set(evidence).size !== evidence.length) throw new Error("evidence IDs must be distinct");
  if (evidence.some((id) => !allowed.has(id))) throw new Error("evidence contains an unknown ID");
  return { decision: result.decision, evidence };
}

export function buildPrompt({ question, documents }) {
  const packet = documents.map((d) => `[${d.id}] ${d.text}`).join("\n");
  return `You are deciding campus placement eligibility from records.

Question: ${question}

Records:
${packet}

Rules, in order:
1. A final policy replaces a draft policy. Ignore superseded draft requirements.
2. An official correction replaces the earlier record it corrects.
3. Verified official records beat informal messages, rumours and unsupported claims.
4. If one proven disqualifier exists under the final policy, decide ineligible and cite only the policy record and the disqualifying record, plus a correction record only if the correction is what proves it.
5. Decide eligible only when every final-policy requirement is proven. Cite the final policy and the smallest set of records proving each requirement. Do not cite drafts, duplicates or unrelated records.
6. If a required fact is missing, or records of equal authority conflict and no correction resolves them, decide insufficient_info. Cite the final policy and the conflicting or nearest relevant records, at most five.
7. Evidence must be the smallest sufficient set: 1 to 5 distinct IDs copied exactly from the records. Never invent an ID.
8. Before answering, check each cited record is necessary. Remove any record whose removal does not weaken the proof.

Return only JSON: {"decision":"eligible|ineligible|insufficient_info","evidence":["D1"]}`;
}

export async function decideWithGroq(input, fetchImpl = fetch) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured");
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    const repair = attempt === 0 ? "" : `\nYour previous answer was invalid: ${lastError.message}. Return corrected JSON only.`;
    const response = await fetchImpl("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Return strict JSON only. Cite the smallest sufficient evidence set." },
          { role: "user", content: buildPrompt(input) + repair }
        ]
      })
    });
    if (!response.ok) throw new Error(`Groq request failed: ${response.status}`);
    const data = await response.json();
    try {
      return validateResult(data.choices?.[0]?.message?.content || "", input.documents);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}
