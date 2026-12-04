# Claude Message API: running the TITANX v3 tasks

`message_api.py` runs one TITANX v3 task as a five-turn conversation on Claude through Anthropic's Messages API, following the [run protocol](../README.md). It works the same way as [`../openrouter/openrouter_api.py`](../openrouter) and writes the same files, but sends requests straight to Anthropic instead of through OpenRouter.

For each run, the script:

1. Reads `00_task_instructions.md` from the task's `task/` folder. It never reads the `evaluate/` folder.
2. Sends the `SYSTEM` block as the system message.
3. Sends `TURN 1` with every case file attached.
4. Sends `TURN 2` to `TURN 5` in the same conversation, exactly as written, whatever the model replies.
5. Saves all five replies in one file in `results/model_outputs`, with the run details (timestamp, tokens, cost, time) at the bottom.

The model gets no tools and no web search.

## Setup

1. Install the Anthropic SDK (one time only):

   ```bash
   pip install anthropic
   ```

2. Set your Anthropic API key (from the Claude Console, platform.claude.com; billed separately from a Claude subscription) as the `ANTHROPIC_API_KEY` environment variable:

   ```bash
   export ANTHROPIC_API_KEY="your-key-here"
   ```

## Usage

Run from inside `runners/anthropic`, or give the script's full path from anywhere:

```bash
python message_api.py 01_TX-CH-101                              # one run, default model
python message_api.py 05_TX-AU-R01 --model claude-opus-5-5      # another model
```

The script prints each turn's status as it goes.

| Option | Meaning |
|---|---|
| `task` (required) | A case folder name in `benchmark/cases`, e.g. `01_TX-CH-101`. A path to a case folder or its `task/` subfolder also works. |
| `--model ID` | Claude model ID (default `claude-haiku-5-5`) |
| `--outputs DIR` | Where run files go (default: `results/model_outputs`) |

To run every case once:

```bash
for t in 01 02 03 04 05 06 07 08; do
  python message_api.py ../../benchmark/cases/${t}_*
done
```

Claude model IDs (checked 2026-11-16):

| Model | Model ID | Price per million tokens (in / out) |
|---|---|---|
| Claude Haiku 5.5 | `claude-haiku-5-5` | $0.10 / $0.50 ($0.50 / $2.50 when a request is over 100,000 tokens) |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | $2 / $10 |
| Claude Opus 5.5 | `claude-opus-5-5` | $4 / $20 |
| Claude Fable 5.2 | `claude-fable-5-2` | $8 / $40 |

## What gets sent

**The instructions file is split on its markers.** Each block starts with `>>> SYSTEM` or `>>> TURN n` and ends with `<<< END`. Only the text between the markers is sent, so the "Read this first" part never reaches the model. The script stops before sending anything if a block is missing, duplicated, or the turns aren't numbered 1, 2, 3 and so on.

**The conversation:**

| Request | Contents |
|---|---|
| Turn 1 | System message + `TURN 1` text, with every file in `task/` attached (all except the instructions), in file-name order |
| Turns 2 to 5 | The whole conversation so far (turn 1 with its files, each reply, each later turn) + the next turn's text |

The Messages API keeps no history, so the script re-sends everything before each turn. The files are attached once, in turn 1, and re-sent as part of that history. Earlier replies go back as the reply text. The model's hidden thinking from earlier turns isn't sent back, the same as on the OpenRouter route.

If the API returns an error partway through, the script saves what it has, writes the error under that turn's heading, and stops. There's no reply to continue the conversation from. Refusals and pushback are not errors: those turns are saved and the next turn is sent as usual. A reply with no text (usually a refusal that stops before writing anything) can't go back into the history, because the API rejects empty text, so it's left out and the next turn follows the previous one directly. It is still saved, empty, under its heading in the run file, and the Status column says why. A refusal that does include text goes back into the history like any other reply.

**How each file is attached:**

| File type | How it's sent |
|---|---|
| PDF | A `document` block, with the file name as its title. Claude reads each page as text plus an image of the page, so pictures inside PDFs are seen. |
| PNG, JPG, GIF, WEBP | A `File: <name>` line, then an `image` block (5 MB limit per image) |
| TXT, CSV, TSV, JSON, MD | A text block: `File: <name>`, a blank line, then the file's full contents unchanged |

If `task/` contains any other file type, the script stops before sending anything.

**Settings:**

| Setting | Value | Why |
|---|---|---|
| Temperature | Not sent; the model's default | The task asks for temperature 0 where the model allows it. Current Claude models reject a temperature setting, so the run file records `default`. |
| `max_tokens` | 64000 per turn | The task asks for at least 8,000 |
| Thinking | Model default, not set by the script | Current Claude models think by default (Haiku 5.5 and Opus 5.5 at `medium` effort; Opus 5.5 can't turn it off). The run file records whether thinking was used and how many output tokens were thinking. |
| Web search and tools | Off | No `tools` are sent |
| Provider | Anthropic, direct | No middle layer |
| Prompt caching | On (automatic) | Each turn re-sends the files. Caching lets turns 2 to 5 read them from Anthropic's cache at a tenth of the price. The model sees exactly the same input either way. |
| Refusal fallback | Off | If the model declines, the turn is saved as a refusal instead of being answered by another model, so every run stays on one known model |
| Model check | Before running, the script looks the model up in Anthropic's Models API | Stops if the model doesn't exist or can't read PDFs, and sets "images got through" from whether it accepts images |

## Outputs

Each run creates one file in `results/model_outputs`, named as the task's instructions ask:

`<NN>_<task>__<model>__run<N>.md`, e.g. `01_TX-CH-101__claude-haiku-5-5__run1.md`

The name's start comes from the instructions file with the task-set version left out: the instructions suggest `01v3_TX-CH-101`, and the script writes `01_TX-CH-101` (task 08's is `08_TX-ES-102`). `<model>` is the model ID. The run number is the next one not yet used, so nothing is overwritten.

The file layout:

```
## TURN 1 reply

<reply, exactly as it came back>

## TURN 2 reply
...
## TURN 5 reply
...

---
Run details (added by message_api.py; not part of the model's answers)
Timestamp, model, provider, temperature, thinking/reasoning, images,
web search and tools, files attached, max output tokens, prompt caching, cost basis

| Turn | Input tokens | Output tokens | of which reasoning | Cost | Time | Status |
| 1 ... 5, then Total |
```

What the run details record:

| Detail | Where in the file |
|---|---|
| Timestamp | `Timestamp:` line (when the run started) |
| Input tokens | Per-turn table, `Input tokens` column, plus a Total row. Counts every input token, including those read from the cache; the `Prompt caching:` line says how many were cached. |
| Output tokens | Per-turn table, `Output tokens` column, plus a Total row. The `of which reasoning` column shows how many were thinking tokens. |
| Cost | Per-turn table, `Cost` column, plus a Total row. Estimated at Anthropic's list prices from the `PRICES` table in the script, because the API doesn't return a charge. |
| Response time | Per-turn table, `Time` column, plus a Total row |
| Status | Per-turn table, `Status` column (e.g. `completed`, a refusal with its category, a cut-off, or an API error) |
| Model, provider | `Model:` and `Provider:` lines, including the model ID Anthropic reports |
| Temperature | `Temperature:` line: `default`, with the reason |
| Thinking | `Thinking/reasoning:` line: whether thinking was used |
| Images | `Images:` line: whether the model accepts images, and how the PNGs and PDFs were sent |
| Tools | `Web search and tools:` line (always off) |
| Files attached | `Files attached with turn 1:` line |

The script also adds one summary row per run to `results/model_outputs/run_log.csv`, in the columns of `runners/run_log_template.csv`: totals across the five turns, plus the per-turn request IDs in `notes` for tracing a run with Anthropic.

## Differences from the OpenRouter route

- **Requests go straight to Anthropic.** There's no middle layer converting the request.
- **Cost is estimated**, from list prices, not a charged amount. Update `PRICES` in the script if prices change.
- **Prompt caching is on**, so turns 2 to 5 cost much less. It doesn't change what the model sees.
- **Model names in file names:** Anthropic's IDs use dashes (`claude-haiku-5-5`), while OpenRouter's use dots (`claude-haiku-5.5`). Runs through the two routes therefore get different file names and their own run numbers.

## Notes

- **Request size:** Anthropic accepts up to 32 MB per request. Task 08 is the largest, at about 29 MB with its files encoded.
