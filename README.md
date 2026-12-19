# Context War

Which five records, or fewer, prove whether a student qualifies?

Built for Klymb Vibe Code. The agent reads a placement question and up to 30 short records, applies final-policy and correction precedence, and returns the smallest sufficient evidence set.

## Live API

`POST /api/context-war`

Request:

```json
{
  "case_id": "demo",
  "question": "Does Asha qualify for the Nexa drive?",
  "documents": [
    {"id": "D1", "text": "Final policy: Nexa requires a CGPA of at least 7.0 and zero active backlogs."},
    {"id": "D2", "text": "Draft policy: Nexa requires a CGPA of at least 7.5."},
    {"id": "D3", "text": "Official student record: Asha has a 7.2 CGPA."},
    {"id": "D5", "text": "Official student record: Asha has no active backlogs."}
  ]
}
```

Response:

```json
{"decision":"eligible","evidence":["D1","D3","D5"]}
```

## Rules enforced

- A final policy replaces its draft.
- An official correction replaces the earlier record.
- One proven disqualifier is enough for `ineligible`.
- Missing evidence or unresolved equal-authority conflict returns `insufficient_info`.
- Evidence is validated before returning: 1–5 distinct IDs, and every ID must exist in the input.
- Invalid model JSON gets one repair retry, then a smaller-model fallback.
- Evidence is cleaned before returning: duplicates and unknown IDs are dropped, maximum five.
- The endpoint also accepts `records`/`docs`, an ID-to-text map, or a plain-text packet, and keeps record metadata (type, date, authority) for precedence decisions.
- If the model is unavailable, it returns a valid `insufficient_info` citing the policy record instead of an error.

## Run locally

Set `GROQ_API_KEY` in the deployment environment. Optional: `GROQ_MODEL` (default `llama-3.3-70b-versatile`).

```bash
npm test
```

Deploy the folder to Vercel. The static demo is `index.html`; the serverless endpoint is `api/context-war.js`.

## Disclosure

Built during the hackathon with AI assistance. No pre-built project code was reused. The demo case is the one supplied in the problem statement.
