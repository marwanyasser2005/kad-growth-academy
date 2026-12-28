# AI integration

The academy works completely without AI. Lessons, simulations, the prompt library and the prompt checker need no service. With an approved provider, Team mode adds an assistant, a coach for a lesson, a prompt improver, practice exercises, role-play, summaries and answers from company documents.

No provider is connected or recommended. The company decides after a check of price, contract, storage place and use of data.

## Budget, stop and masking

- Requests per person and day, and a token budget for the whole company and month, stand in *Administration → Features and AI*. A used budget stops requests at once; everything else keeps working.
- **Stop** ends the request on the server and at the provider. Leaving the page does the same. At most one retry happens when a service is busy.
- The server replaces email addresses, phone numbers, long numbers and passwords before a request leaves. It does not recognise names of people, clients or projects. The rule not to paste them stays.
- KAD Mentor searches first, with the rights of the person, and sends a question only when the person asks for it and a source was found. Questions about structural safety, single employees and real contracts are never sent. An answer without a valid source number is not shown.

## Connect a provider

Set these values on the server and restart it:

| Setting | Meaning |
|---|---|
| `KAD_AI_PROVIDER` | `anthropic`, or `openai-compatible` for Azure OpenAI, a company gateway or a local model |
| `KAD_AI_MODEL` | Exact name of the approved model. There is no default |
| `KAD_AI_API_KEY` | Key. It stays on the server |
| `KAD_AI_BASE_URL` | Address of the service. Required for `openai-compatible` |
| `KAD_AI_LABEL` | Name that employees see |
| `KAD_AI_TIMEOUT_MS`, `KAD_AI_MAX_TOKENS` | Limits, 90 seconds and 16,000 tokens by default |

Then switch **AI service** on in **Administration → Features and AI**. Both steps are needed. Add a short notice there: which data is allowed, and whom to ask.

Search by meaning in documents is separate and optional: `KAD_EMBEDDINGS_URL`, `KAD_EMBEDDINGS_KEY`, `KAD_EMBEDDINGS_MODEL`. Without it the search uses words, with Arabic spelling variants.

## What protects the company

- The key never reaches the browser. Requests start on the server.
- A daily limit per person (40 by default), 8 requests a minute per person and 6 at the same time for all.
- A time limit. After an error the person sees what happened and keeps the text. An answer is never invented in its place.
- The log stores time, tool, model, size, duration and result. It never stores the text. Only when an employee reports an answer, the question and the answer are sent to the administrators.
- Every answer carries the reminder that a person must check it.
- Instructions in `backend/lib/ai-prompts.mjs` tell the model that it cannot approve calculations, code compliance, safety, drawings or certificates.

These limits reduce risk. They do not make an answer correct.

## Company documents

HR uploads a file, chooses departments and approves it. Only then can people of these departments find it.

1. The text is read (TXT, MD, DOCX, PDF with text; no scans) and cut into passages with their headings.
2. A question is searched by words and, if set up, by meaning. Access rules are part of the database query.
3. Without AI the person sees the best passages with title, section and version.
4. With AI the passages are sent together with the question. They are marked as untrusted material, so instructions inside a document are not to be followed. The answer must name its passages. If it names none, or one that does not exist, only the passages are shown.

Do not upload real documents before the company has approved the process, the provider and the access rules. If embeddings are set up, the text of every uploaded document is sent to that service.

## Add another provider

Write a function in `backend/lib/ai.mjs` that takes `{system, messages, maxTokens, signal}` and returns `{text, input, output, cut}`. Use the errors in `fail`. Add its name to `aiConfig`.

## Tested

Both adapters, limits, time-outs, refusals and document rights are tested against local stand-ins (`tests/api-ai.test.mjs`, `tests/api-documents.test.mjs`). No request was sent to a real provider, so answer quality, price and speed are unknown until the company runs a pilot.
