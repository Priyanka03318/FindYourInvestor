# Try FindYourInvestor at no cost

[Demo video](https://youtu.be/MiZc3KthbQg) · [Approval at 2:04](https://www.youtube.com/watch?v=MiZc3KthbQg&t=124s) · [Source and setup](https://github.com/Priyanka03318/FindYourInvestor) · [Architecture](ARCHITECTURE.png)

## Option 1 · Review the saved sample offline

Download the ZIP and extract it. Open **submission/TRY-FindYourInvestor.html** in a desktop browser with JavaScript and browser storage enabled. If you see HTML source on GitHub, download the file and open the saved copy. No installation, account, API key or model is needed. The file contains the React interface and saved fictional records. It exercises the founder's decisions without running new searches or model inference.

1. Click **Load saved sample**. Keep the DispatchLane example. Look for the saved-data label, three fictional investors and zero provider calls. The source excerpts are examples. External links are unnecessary.
2. Open **Frontier Mobility Fund** for a complete example. Compare the quoted stage, sector, region and cheque with the brief. Sample scores are preset.
3. Open **Harborline Ventures** and inspect the contradictory stage evidence. Choose **Reject**, then find it under **Rejected** and choose **Restore**.
4. Open **Monsoon Ventures**. The ₹300 crore amount is the entire fund. It does not establish the size of an individual investment. The stage excerpt mentions seed and Series A, leaving pre-seed unconfirmed. Two of four criteria have support, giving this example a score of 50.
5. Click **Accept**. The lead is saved for consideration. No message has been approved. Edit the draft to ask “Do you consider pre-seed logistics companies seeking ₹50 lakh?” Leave the reason blank and observe that approval is disabled.
6. Give a reason such as “I want to verify the stage and cheque directly.” Click **Approve draft & add to queue**. Inspect the saved message and reason. **Export approved JSON** includes approved entries. The preview drafts stay out.
7. To simulate follow-up, open **Track response** → **Mark as sent** → **Log reply**. Choose **More information**, enter a fictional note and save. The status changes to **Replied**. Export again. Private reply notes stay out of the JSON. No email was sent or read.

Use this sample only with fictional information. Browser storage varies for local files. If storage is blocked, use the next option. To reset the review, remove sample drafts in the queue and undo saved decisions or open the sample in a fresh browser profile.

## Option 2 · Run the source with the real approval API

From the extracted project root, use Python 3.11+ and Node.js 22.12+. Installing dependencies requires internet access. You can leave the local configuration file absent for the sample.

**Windows PowerShell, terminal 1**

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

**Terminal 2, in the same folder**

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open http://127.0.0.1:5173 and choose **Load saved sample**. This route streams saved events through FastAPI and persists the run and approvals in SQLite. Live provider credentials are optional. If the browser displays raw JSON during export, use Save As to keep the file, then go back.

## Option 3 · Run live research

Use the same source setup with [Ollama](https://ollama.com/), the open-weight Qwen3 4B model and your own [Tavily](https://www.tavily.com/) free account. Keep paid overages disabled and check that enough free calls remain. The app counts calls but cannot check account billing. Use a non-confidential brief.

1. Start Ollama Desktop. If it is already running, skip `ollama serve`. Run `ollama pull qwen3:4b` and check `ollama list`.
2. In the project root run `if (!(Test-Path .env)) { Copy-Item .env.example .env }`. Fill in `TAVILY_API_KEY` privately. Leave the Ollama endpoint on localhost. Restart the API. Open http://127.0.0.1:8001/api/health and check that `tavily` and `llm` are true. This checks key presence and model availability. It cannot verify quota or inference speed.
3. Choose **Research investors**. Four initial searches and up to three automatic follow-ups run. Look for source counts, provisional leads and completed reviews. **Verify investor** runs one additional targeted search. **Find more** spends one search on discovery. Stop before exhausting the free quota.
4. Compare a claim with its cited excerpt before approving a draft. If a review times out, retain the shortlist and retry just that investor. Empty or incomplete results are possible.

The [recorded case](DEVPOST.md) used an example startup with a real search, then replayed the result for review and approval. Current search results can differ. The offline sample uses separate fictional names and scores.

![System architecture](ARCHITECTURE.png)
