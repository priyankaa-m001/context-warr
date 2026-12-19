# AI-usage log

## Problem selection

Prompt: compare Context War, Deception Challenge and The Crisis Manager for buildability in the remaining hackathon time.

Decision: Context War, because it has one required endpoint, strict JSON output and the smallest scope. Crisis Manager was rejected because venue, staffing, budget and time constraints make infeasible schedules likely. Deception Challenge was kept as backup because it needs more decision types and explanation fields.

## Build prompt

Build a Vercel project with:
- a static demo page using the supplied Nexa/Asha case;
- `POST /api/context-war` accepting case ID, question and documents;
- an LLM call with rules for final policy over draft, official correction over earlier record, proven disqualifier, missing evidence and equal-authority conflict;
- smallest sufficient evidence set, maximum five IDs;
- server-side validation of decision, evidence count, distinct IDs and known IDs;
- one repair retry when the model returns invalid JSON or invalid IDs.

## Steering decisions

- Temperature set to 0 for repeatable decisions.
- The model is told to remove any cited record whose removal does not weaken the proof, because extra evidence loses points.
- For `ineligible`, the prompt limits citations to the policy and disqualifying record unless a correction is what proves the disqualifier.
- API keys stay in deployment environment variables, never in the repo.

## Tests

- Demo evidence set `D1, D3, D5` is accepted by the validator.
- Unknown IDs and duplicate IDs are rejected.
- Run with `npm test`.
