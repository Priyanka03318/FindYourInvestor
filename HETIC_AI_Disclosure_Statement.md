# HETIC AI Disclosure Statement

## System used

- Python identifies named fund profiles. Fallback name extraction, selection of evidence for each criterion and personalized draft wording use **Qwen3 4B through Ollama running locally**. The HETIC hackathon build has no hosted LLM provider or paid model fallback.
- Public web, indexed LinkedIn, and indexed X search use **Tavily's free tier**. Search coverage is based on Tavily's indexed public results and does not represent direct access to LinkedIn or X.
- Codex was used during development to implement and revise the React/TypeScript interface, FastAPI research workflow, SQLite persistence, evidence checks, tests, and setup documentation. Codex is not called by the running application.

## Search usage

Each live run makes four initial searches in parallel: two public web searches, one LinkedIn-domain search, and one X/Twitter-domain search. The agent may then make up to three targeted web lookups, one per discovered candidate. Expected usage is normally 4–7 Tavily calls per run, with a Python-enforced maximum of 50 calls and no automatic retries. Ollama readiness and model installation are checked before a run can spend Tavily calls.

## Human oversight

The system ranks prospects from retrieved source material. Python verifies quoted excerpts against the retrieved text and downgrades unsupported evidence to unknown. Search results and model assessments can still be incomplete or mistaken. The founder inspects sources, edits outreach drafts, and approves each exact draft before export. The application does not send messages; the founder sends them manually.

## Demo data

**Load saved sample** uses fictional investors and reserved example.org citations. Sample content is labeled as fictional saved data and must not be represented as live research.


## Shortlist and verification

Four initial searches request up to 50 results in total. Named prospects are deduplicated and the list holds up to 50 investors. Up to three get automatic follow-ups and local reviews for speed. Select a card and click **Verify investor** to search for missing evidence and run a local review. **Find more** requests another batch. Each button uses one additional basic Tavily search within the same 50-call budget. A request can return duplicates or no additional evidence. Saved sample mode uses zero calls. Use a free account with paid overages disabled.
