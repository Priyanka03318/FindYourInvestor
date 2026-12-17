## Inspiration

Would you pitch a fund if you needed a ₹50 lakh cheque and two investor directories gave you different answers?

That was the problem we wanted to solve. A founder can find plenty of names. The slower part is deciding which claims are safe to put in an email. A fund's total capital tells you very little about its first cheque. An office in India does not establish a mandate to invest across India.

We built FindYourInvestor to help founders make that decision with the source open beside the draft.

## What it does

A founder enters a startup brief. The agent searches public sources, groups duplicate names, ranks prospects and shows the excerpts behind each assessment. The founder can investigate gaps, reject a lead or edit a message. Only approved drafts enter the export queue. The founder sends the message separately and can log replies by hand.

In our [2 minute 42 second demo](https://youtu.be/MiZc3KthbQg), DispatchLane is an example logistics startup raising at pre-seed in India. The recorded search returned 50 initial results and 36 distinct prospects. We prioritised three for review. After a targeted follow-up, Supply Chain Labs scored **75/100**. Three of four requested criteria had support. That score measures evidence coverage. It says nothing about the likelihood of funding.

The missing quarter changed the email. Instead of assuming a cheque size, the founder asked whether ₹50 lakh would fit. The recording replays a real research run and shows an approval in an isolated workspace. The reply is simulated. No investor was contacted.

## How we built it

React and TypeScript display progress as FastAPI streams Server-Sent Events. Python checks the local model before launching four parallel searches. It groups leads and selects up to eight passages per investor. Qwen3 4B, running through Ollama, returns a passage number for support, a negative number for exclusion or zero for uncertainty.

Python retrieves the cited text, checks that each quote appears in a retrieved excerpt and applies rules for stage, sector, geography and cheque size. SQLite stores runs and approved drafts. The app can keep completed work when one source or review fails.

## Challenges we ran into

Local inference sometimes timed out. We separated discovery from review so a founder could inspect prospects immediately and retry one investor without repeating the whole search. We also learned that a real quote can still lead to the wrong conclusion. An office address alone no longer counts as an investment mandate.

## Accomplishments that we're proud of

The demo makes an uncertain result useful. The founder can challenge a claim, change the message and preserve the reason for reaching out alongside the approved wording and citations. A judge can try this decision without an API key.

## What we learned

The most useful question in the demo came from a missing fact. Showing the gap gave the founder a specific reason to edit the draft before it left the workspace.

## What's next for FindYourInvestor

We want to compare conflicting sources across more criteria, improve currency and cheque-range handling, and measure the time founders spend correcting research in a controlled comparison.

## Try it at no cost

[Public code and installation instructions](https://github.com/Priyanka03318/FindYourInvestor) · [Watch the human checkpoint](https://www.youtube.com/watch?v=MiZc3KthbQg&t=124s)

Download the repository ZIP, extract it and open `submission/TRY-FindYourInvestor.html` in a desktop browser. Alternatively, with Node.js 22.12 or newer, run `npm ci` and `npm run dev` in the repository and open the local address. Choose **Load saved sample**. The three fictional profiles exercise the review and approval experience without provider calls. Open Monsoon Ventures. Its ₹300 crore fund total leaves the individual cheque unresolved. Edit the message, enter a reason and approve it. Export the JSON from the outreach queue.

For fresh research, follow the README to start FastAPI, install Qwen3 4B locally and configure a Tavily free account. Search results vary.

## AI Disclosure Statement

We ran Qwen locally and used only Tavily's free tier, with no paid runtime credits or overages.

- **Qwen3 4B by the Qwen team, via local Ollama.** This open-weight model handles fallback name extraction, evidence selection and one draft sentence for strong matches. The initial run can make zero to seven local generation calls. A manual verification can add up to two. There is no hosted model fallback.
- **Tavily Search, free tier for live use.** Four basic searches cover the public web and publicly indexed LinkedIn and X results. Up to three targeted searches bring the automatic total to four through seven. Verify and Find more each add one search, up to 50 per run. The recorded case used eight including the manual check. The saved sample uses zero search and generation calls.
- **Local application tools.** Python, FastAPI, HTTPX and Pydantic manage requests and validation. SQLite stores local records. React, TypeScript, Vite and Tailwind CSS power the interface. These tools require no paid AI service.
- **Development and media.** OpenAI Codex assisted with implementation, debugging, test code, documentation and video editing. OpenAI image generation helped create the thumbnail. Local Whisper base.en via sherpa-onnx helped prepare captions. We tried local Pocket TTS for earlier cuts. The submitted narration is Priyanka's own recording. These tools make zero calls during a run.

## Time-Saved Report

**We estimate 15 minutes saved on a three-investor review, from 30 minutes to 15 minutes.** This 50% estimate is a planning assumption. We have not run a timed founder study.

- **Before**, allow 7 minutes to search and merge names, 15 minutes to check three profiles at 5 minutes each, and 8 minutes to draft, verify and record one introduction.
- **With the agent**, allow 4 minutes for the brief, search and local processing, 6 minutes to inspect three profiles at 2 minutes each, and 5 minutes to edit, justify, approve and export one draft.

Both workflows end with one reviewed message and supporting references. Installation, sending and waiting for replies are outside both estimates. If a timeout adds five minutes, the estimated saving drops to ten minutes. The edited video duration is separate from this estimate.

## Human Judgment

The agent proposes evidence and wording. The founder checks the sources, decides whether to pursue the lead, chooses what traction to share and approves the exact wording. Accepting an investor alone never queues a draft. For a partial or unsuitable match, approval requires a reason of at least eight characters. A founder can reject the lead or leave the message unapproved. Sending remains a separate human action because the founder is responsible for each claim.

## Responsible AI

- **Data and privacy.** Live searches send selected criteria and investor names to Tavily. The standard queries omit the pitch and traction. Ollama runs locally. The app stores research and drafts in local SQLite and caches queue data and decisions in browser storage. Exports can contain contact details, reasons and sources. Reply notes stay out of the export. Use non-sensitive briefs on a trusted device.
- **Coverage and bias.** Public indexes favour well-documented funds and English-language sources. Smaller firms may be missed. The agent has no private LinkedIn, X or inbox access. An unconfirmed criterion means that the material we retrieved did not settle it.
- **Failure cases.** Stale directories, similar names, missing snippets, timeouts and incomplete currency matching can distort fit. A quotation check establishes that text was retrieved. Its meaning and current accuracy still need human review. Verify contact details and any generated wording before sending.
