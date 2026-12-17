# HETIC AI Disclosure Statement

FindYourInvestor helps a founder review investor evidence and prepare a message. The following counts cover one research run. Generation calls and search calls are counted separately.

| Model or tool | Access and role | Estimated use |
|---|---|---|
| Qwen3 4B by the Qwen team, served locally by Ollama | Open weights. Selects evidence references, proposes names if parsing fails and writes one sentence for strong matches. | 0–7 generation calls in the automatic phase. Each manual verification adds 0–2. |
| Tavily Search | Free tier required for the hackathon. Retrieves public snippets. Social results come from domain filters. | 4 initial basic searches and 0–3 follow-ups. Each manual search or verification adds one. 50 total per run including manual actions. |
| Python, FastAPI, Uvicorn, HTTPX, Pydantic, python-dotenv | Local open-source software. Configuration, health checks, search, validation, event streaming and approval enforcement. | No separate AI service. Ollama model-list checks are local and excluded from generation totals. |
| React, TypeScript, Vite, Tailwind CSS, PostCSS, Autoprefixer, Lucide, shadcn-style Button, clsx, tailwind-merge and class-variance-authority | Open-source UI and build dependencies. DM Sans and Manrope are requested from Google Fonts in the standard app. The standalone sample uses local font fallbacks. | No model calls. |
| SQLite and browser storage | Local run history, draft queue, decisions and manual response tracking. | No external service calls. |

The generation estimate includes at most one fallback extraction, three assessments and three strong-match sentences. The output limit is 128 tokens per generation request, or at most 896 requested output tokens in the automatic phase. Input size varies. A partial introduction can use a Python template. The recorded case used eight basic searches including a manual verification. A fresh run may differ. A missing key or failed model preflight stops the live run before the first search.

The team used Tavily's free tier with no paid credits or overages for the recorded run. Qwen3 4B ran locally. The code counts search requests and cannot determine another user's billing plan. Live use requires remaining free quota and paid overages disabled. The standalone sample makes zero search or inference calls.

## Development and demo production

OpenAI Codex assisted with code, workflow design, tests, documentation, script drafting and video editing. OpenAI image generation assisted with the video thumbnail. Local Whisper base.en through sherpa-onnx assisted with English subtitles. Local Pocket TTS was explored on earlier drafts. The final narration is a human recording by Priyanka. FFmpeg, Python, Pillow and NumPy supported media production. None of these development or production tools is called by the running agent. The app runs without an OpenAI account.

## System used

- Python identifies named fund profiles. Fallback name extraction, selection of evidence for each criterion and personalized draft wording use **Qwen3 4B through Ollama running locally**. The HETIC hackathon build has no hosted LLM provider or paid model fallback.
- Public web, indexed LinkedIn, and indexed X search use **Tavily's free tier**. Search coverage is based on Tavily's indexed public results and does not represent direct access to LinkedIn or X.
- Codex was used during development to implement and revise the React/TypeScript interface, FastAPI research workflow, SQLite persistence, evidence checks, tests, and setup documentation. Codex is not called by the running application.

## Search usage

Each live run makes four initial searches in parallel: two public web searches, one LinkedIn-domain search, and one X/Twitter-domain search. The agent may then make up to three targeted web lookups, one per discovered candidate. Expected usage is normally 4–7 Tavily calls per run, with a Python-enforced maximum of 50 calls and no automatic retries. Ollama readiness and model installation are checked before a run can spend Tavily calls.

## Human oversight

The system ranks prospects from retrieved source material. Python verifies quoted excerpts against the retrieved text and downgrades unsupported evidence to unknown. Search results and model assessments can still be incomplete or mistaken. The founder inspects sources, edits outreach drafts, and approves each exact draft before export. The application does not send messages; the founder sends them manually.

## Demo data

**Load saved sample** uses fictional investors and illustrative citations. The sample includes example.org links and an illustrative LinkedIn URL. No sample link establishes a factual claim about a real investor. The video shows a separate recorded research case with a simulated reply.


## Shortlist and verification

Four initial searches request up to 50 results in total. Named prospects are deduplicated and the list holds up to 50 investors. Up to three get automatic follow-ups and local reviews for speed. Select a card and click **Verify investor** to search for missing evidence and run a local review. **Find more** requests another batch. Each button uses one additional basic Tavily search within the same 50-call budget. A request can return duplicates or no additional evidence. Saved sample mode uses zero calls. Use a free account with paid overages disabled.
