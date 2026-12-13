# HETIC Investor Intelligence

A local fundraising research desk for a founder to discover investors, inspect the evidence, edit an outreach draft, and approve it before exporting. Research is advisory; messages are always sent manually by the founder.

## Quick start (Windows PowerShell)

Requires Python 3.11+ and Node.js 20+.

```powershell
git clone https://github.com/Priyanka03318/FindYourInvestor.git
Set-Location FindYourInvestor
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` and set `TAVILY_API_KEY` to a Tavily free-tier key. The model runs locally through Ollama; this hackathon build has no hosted or paid LLM fallback. Start Ollama and download the free model before launching:

```powershell
# Start only if the Ollama desktop service is not already running
ollama serve
# In another terminal:
ollama pull qwen3:4b
```

Then start the API and UI in separate terminals:

```powershell
# Terminal 1: API
.\.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload --port 8001
```

```powershell
# Terminal 2: UI
npm install
npm run dev
```

Open <http://localhost:5173>. Click **Load saved sample** for a complete fictional run without API keys, internet, or Ollama. Click **Research investors** for Tavily free-tier search and local Qwen3 4B extraction. The API checks Ollama reachability and model installation before it spends any Tavily search credits. The API reads `.env` from the project root.

### Fedora

```bash
python3 -m venv .venv && source .venv/bin/activate
python -m pip install -r backend/requirements.txt
cp .env.example .env
# Edit .env with a Tavily free-tier key
uvicorn backend.main:app --reload --port 8001
```

In another terminal: `npm install && npm run dev`, then open <http://localhost:5173>.

## Configuration

| Variable | Purpose |
|---|---|
| `TAVILY_API_KEY` | Tavily Search API key (public web and domain-filtered indexed LinkedIn/X search) |
| `LLM_PROVIDER` | Fixed to `ollama` in the HETIC hackathon build; hosted providers are not called |
| `OLLAMA_URL` | Local Ollama endpoint, `http://localhost:11434` |
| `OLLAMA_MODEL` | Local free model, `qwen3:4b` |
| `DATABASE_PATH` | SQLite location, default `./data/investors.db` |
| `FRONTEND_ORIGIN` | CORS origin, default `http://localhost:5173` |

The app uses Ollama's local chat API with JSON Schema-constrained responses and disables optional reasoning for extraction. Python validates the returned structure and checks quotes against retrieved excerpts. Each review has 30 seconds within a shared 65-second review budget. Timed-out cards stay available for manual inspection. If Ollama is offline, the app says so before search. If Qwen3 is missing, it asks you to run `ollama pull qwen3:4b` before search. Do not expose the Ollama port to an untrusted network.

## Research and evidence behavior

- Four bounded initial searches run concurrently: two web searches, one LinkedIn-domain search, and one X/Twitter-domain search. Each lane reports **Found results**, **No indexed results**, or **Unavailable**. Coverage reflects public results indexed by Tavily; it is not direct LinkedIn/X access, and absence is not evidence of absence.
- Tavily free-tier calls are made server-side. Social hosts are validated after retrieval. Four initial searches run in parallel, followed by at most one targeted web lookup for each of up to three candidates: normally 4–7 calls and never more than the hard cap of 50; retries are disabled. Named fund profiles appear as provisional cards. Qwen extracts names when no profile matches. It evaluates up to five attributed snippets per candidate in sequence. Each card updates as its review finishes. Check Tavily's current free-tier quota before a live demo.
- The model returns candidate claims and source IDs. Python checks each quote against retrieved excerpts. Unsupported/missing assessments become unknown. Retrieved text is treated as untrusted input. The sample's fictional sources are clearly marked in the UI and are never presented as live.
- SQLite stores run metadata, candidate evidence, and approved drafts. Queue uniqueness is by startup and candidate. A non-contact recommendation needs a founder override reason at the API boundary. The queue supports inline editing and reapproval; only the saved approved version exports. If the local API is unreachable during sample mode, the bundled fictional sample and browser-origin local storage keep the demo flow available until the API returns.
- Only local Ollama with `qwen3:4b` is active for model work. No paid or hosted model fallback exists. Tavily is used on its free tier for live search; the saved sample requires no service or key.

## Demo script (90 seconds)

1. **0:00–0:12** — Say: “DispatchLane is raising a pre-seed round for logistics software in India; we need at least ₹50 lakh checks.” Point to the brief and the explicit permission for the pilot statement.
2. **0:12–0:25** — Click **Load saved sample**. Call out the saved fictional label and watch web, LinkedIn, and X coverage statuses arrive.
3. **0:25–0:42** — Open Frontier Mobility Fund. Walk through the official thesis quote and each supported stage, sector, geography, and check size criterion. Open its indexed LinkedIn source.
4. **0:42–0:56** — Open Monsoon Ventures. Explain that ₹300 crore is a fund size, not an investor check, so check size stays unconfirmed. Show the suggested introduction and select **Use reason** to enable approval. Open Harborline to show the current thesis and old directory conflict.
5. **0:56–1:13** — Return to Frontier, edit the personalization, and click **Approve draft & add to queue**. Note that no message is sent by the app.
6. **1:13–1:30** — Open **Outreach queue**, show approval time/provenance, and click **Export approved JSON**.

## Evaluation notes

No founder-versus-agent timing study has been run. Record comparable batches, including all review/edit time, factual corrections, unsuitable investors accepted, and decisions changed after source inspection. Results template:

| Batch | Method | Prospects reviewed | Total minutes | Corrections | Unsuitable accepted | Decisions changed | Conditions |
|---|---|---:|---:|---:|---:|---:|---|
| — | Founder usual workflow | — | — | — | — | — | — |
| — | HETIC agent-assisted | — | — | — | — | — | — |

## Known limitations

- The live candidate review is bounded to four initial searches and up to three automatic web follow-ups before manual searches. Search retries are disabled. No automatic retries are attempted.
- The demo's polished sample evidence uses reserved `example.org` links and fictional excerpts; do not treat them as real investors or open them as live citations.
- Export is JSON. With the API available, sample/live run history and approved drafts persist in SQLite. In offline browser fallback, the queue persists in local storage for the same app origin and browser profile.


## Shortlist and verification

Four initial searches request up to 50 results in total. Named prospects are deduplicated and the list holds up to 50 investors. Up to three get automatic follow-ups and local reviews for speed. Select a card and click **Verify investor** to search for missing evidence and run a local review. **Find more** requests another batch. Each button uses one additional basic Tavily search within the same 50-call budget. A request can return duplicates or no additional evidence. Saved sample mode uses zero calls. Use a free account with paid overages disabled.


### Recording the outreach queue

With an empty queue, open **Outreach queue** to show two fictional previews. **Review sample draft** loads a saved research run without provider calls. Select a follow-up reason for a partial match or write at least eight characters. Approve the exact message to include it in the queue and export. Sample contacts use reserved .example addresses.

Live profiles show attributed email addresses and labeled phone numbers when available in retrieved text. Published terms can appear even when they do not confirm the requested stage or minimum check. A reviewed fund with supporting evidence and no mismatch or conflict gets an editable introductory template for partial fit, with a link to the supporting excerpt. This adds no model or search calls.
