# FindYourInvestor

FindYourInvestor helps founders decide **who to pitch and what to ask**. It turns a startup brief into a ranked shortlist, shows the source excerpts behind each match, and prepares an outreach draft for the founder to review.

[Watch the 2:42 demo](https://youtu.be/MiZc3KthbQg) · [Jump to founder approval](https://www.youtube.com/watch?v=MiZc3KthbQg&t=124s) · [Architecture](submission/ARCHITECTURE.png) · [AI disclosure](HETIC_AI_Disclosure_Statement.md)

## Try it without installing anything

1. [Download the project ZIP](https://github.com/Priyanka03318/FindYourInvestor/archive/refs/heads/main.zip), extract it, and open **`submission/TRY-FindYourInvestor.html`** in a desktop browser.
2. Choose **Load saved sample** and open **Monsoon Ventures**. Its ₹300 crore fund total leaves two questions open. Does it invest at pre-seed, and would it write a ₹50 lakh cheque?
3. Choose **Accept** to save the lead. Edit the draft, enter a reason for following up and select **Approve draft & add to queue**.
4. In the outreach queue, choose **Export approved JSON**. To simulate a reply, open **Track response** → **Mark as sent** → **Log reply**.

The sample uses fictional investors and browser storage. It works offline with no keys, model downloads or API calls. The video replays a real research run. No investor was contacted.

## How the agent evaluates fit

In the recorded run, Supply Chain Labs scored **75/100** because sources supported three of four requested criteria. The score measures evidence coverage, so it cannot predict funding odds.

| Criterion | Finding in the recorded run |
| --- | --- |
| Stage | A profile explicitly mentioned pre-seed. |
| Sector | The fund listed logistics among its investment areas. |
| Geography | An excerpt described investing across India. An office address alone would be insufficient. |
| Cheque size | No retrieved passage confirmed a ₹50 lakh investment. |

The founder turned the gap into a question in the draft. **“Would you consider a ₹50 lakh investment at pre-seed?”**

## How it works

| Step | What happens |
| --- | --- |
| Search | FastAPI checks Ollama and the search key, then launches four Tavily queries across the web and publicly indexed LinkedIn and X pages. React receives progress via Server-Sent Events. |
| Review | Python merges duplicates and prioritises three leads. Local Qwen3 4B selects numbered passages. Python checks quotes against the excerpts and flags gaps. Timed-out reviews can be retried individually. |
| Approve | Accepting a lead saves it for follow-up. Only approved wording enters the export queue. Approving a weaker match requires a reason of at least eight characters. |
| Follow up | Send manually, then log replies in **Responses**. The app has no inbox access. Reply notes stay out of exports. |

<details>
<summary>View the architecture diagram</summary>

![Research, evidence checks, approval and follow-up](submission/ARCHITECTURE.png)

</details>

## Run the app locally

Use Python 3.11+ and Node.js 22.12+. For **Load saved sample**, skip the Ollama and `.env` steps below. This lets you try the FastAPI approval flow and SQLite storage without credentials.

For **Research investors**, start [Ollama](https://ollama.com/) before pulling the model and use a [Tavily](https://www.tavily.com/) free-tier key.

<details>
<summary>Windows PowerShell</summary>

```powershell
git clone https://github.com/Priyanka03318/FindYourInvestor.git
Set-Location FindYourInvestor
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm.cmd ci
ollama pull qwen3:4b
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

For live research, set `TAVILY_API_KEY` in `.env`. Start each service from the project root in a separate terminal.

```powershell
# Terminal 1
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

```powershell
# Terminal 2
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

</details>

<details>
<summary>Linux and macOS setup</summary>

With Ollama running, open a terminal and run these commands.

```bash
git clone https://github.com/Priyanka03318/FindYourInvestor.git
cd FindYourInvestor
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm ci
ollama pull qwen3:4b
cp -n .env.example .env
```

For live research, set `TAVILY_API_KEY` in `.env`. Run `.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8001` in one terminal and `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort` in another.

</details>

Open [FindYourInvestor](http://127.0.0.1:5173) and choose **Load saved sample** or **Research investors**. Check [API health](http://127.0.0.1:8001/api/health) if setup fails.

**Budget.** A run uses 4–7 automatic searches. **Verify investor** and **Find more** each use one more, capped at 50 per run. Keep paid overages disabled.

**Privacy.** Tavily receives search criteria and investor names. Inference stays local. SQLite stores runs and approvals. The browser caches the queue and decisions.

Built for the HETIC AI Agents for Founders Challenge. [Project story and time estimate](submission/DEVPOST.md) · [Human judgment](submission/DEVPOST.md#human-judgment) · [Responsible AI](submission/DEVPOST.md#responsible-ai)
