# OpenRouter, PDFs as page images: running the TITANX tasks

`openrouter_Chinese_api.py` is the same five-turn runner as [`../openrouter/openrouter_api.py`](../openrouter), with one change: **PDFs are sent as page images**. Use it for OpenRouter models that can't read PDF files. In TITANX v1.0 it ran the three Chinese API models: Kimi K3.1 Pro, Qwen4 Max and DeepSeek V4.1 Flash.

Each PDF page is rendered in memory as a JPEG (1600 px on the long side, quality 85) and sent as an image, labelled with its file name and page number. No text layer is sent, and no image files are written to disk.

Everything else follows the [run protocol](../README.md) and the OpenRouter runner: the instruction file is split on its markers, all files go with turn 1, every turn goes into one conversation, and the run file and run log are written the same way.

## Setup

1. Install the OpenAI SDK and PyMuPDF (one time only):

   ```bash
   pip install openai pymupdf
   ```

2. Set your OpenRouter key (it starts with `sk-or-v1-`, from openrouter.ai/keys) as the `OPENROUTER_API_KEY` environment variable, or put it on its own in `openrouter_api_key.txt` in the repository root. Both OpenRouter runners look there.

   ```bash
   export OPENROUTER_API_KEY="sk-or-v1-..."
   ```

   Never commit the key. `openrouter_api_key.txt` is listed in `.gitignore`.

## Usage

```bash
python openrouter_Chinese_api.py 05_TX-AU-R01                                  # default model
python openrouter_Chinese_api.py 05_TX-AU-R01 --model moonshotai/kimi-k3.1-pro # another model
python openrouter_Chinese_api.py 08_TX-ES-102_Bracken_House --check            # build turn 1 only, send nothing
```

| Option | Meaning |
|---|---|
| `task` (required) | A case folder name in `benchmark/cases`, e.g. `01_TX-CH-101`. A path to a case folder or its `task/` subfolder also works. |
| `--model ID` | OpenRouter model ID (default `deepseek/deepseek-v4.1-flash-1017`). See openrouter.ai/models. |
| `--provider SLUG` | The provider to pin the request to. Default: the model maker's own, e.g. `deepseek`, `moonshotai`, or `alibaba` for `qwen/...` models. |
| `--allow-training` | Allow providers that may train on the data sent. Needed for DeepSeek's own service. Recorded in the run details and the run log. |
| `--check` | Build the turn 1 message and print the page count and request size. Nothing is sent to the API. |
| `--outputs DIR` | Where run files go (default: `results/model_outputs`) |

## Differences from the native PDF runner

| | `openrouter_api.py` | `openrouter_Chinese_api.py` |
|---|---|---|
| PDFs | Sent as files, with the `file-parser` plugin set to `native` | Each page sent as a JPEG image, with no text layer |
| Model check | Stops if the model can't read PDF files | Stops if the model can't accept images |
| Default provider | The part of the model ID before `/` | The maker's own provider (`qwen/...` goes to `alibaba`) |
| Extra options | | `--allow-training`, `--check` |
| Run details | | Adds a `PDFs:` line with the PDF and page counts |

Page images and native PDFs are different inputs. A model that gets page images has to read the text from the picture. Keep this in mind when you compare models across the two runners.
