import argparse
import base64
import sys
import time
from datetime import datetime
from pathlib import Path

import openai
from openai import OpenAI

MODEL = "gpt-6-luna"
MAX_OUTPUT_TOKENS = 64000
OUTPUT_DIR = Path(__file__).parent / "outputs"

# List prices in US dollars per million tokens, standard processing, prompts up to 272K
# input tokens, from developers.openai.com/api/docs/pricing (checked 2026-11-13).
# cache_write is the default 30-minute cache write price.
# Add a row to use another model, and update rows if prices change.
PRICES = {
    "gpt-6-astra":   {"input": 10.00, "cached": 1.00, "cache_write": 12.50, "output": 50.00},
    "gpt-6-sol":     {"input": 2.00,  "cached": 0.20, "cache_write": 2.50,  "output": 10.00},
    "gpt-6.1-sol":   {"input": 2.00,  "cached": 0.10, "cache_write": 2.50,  "output": 10.00},
    "gpt-6.1-terra": {"input": 1.00,  "cached": 0.05, "cache_write": 1.25,  "output": 5.00},
    "gpt-6-luna":    {"input": 0.10,  "cached": 0.01, "cache_write": 0.125, "output": 0.50},
}

# Prompts over 272K input tokens cost 2x for input and cache, and 1.5x for output.
LONG_PROMPT_THRESHOLD = 272_000

# File types that can be attached, by extension
MEDIA_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
}
MAX_PDF_BYTES_TOTAL = 50 * 1024 * 1024  # the API's combined limit for attached files


def estimate_cost(model, usage):
    """Rough cost of one request in US dollars, or None if the model's price isn't listed.

    Assumes standard processing and the default 30-minute cache writes.
    Each input token is billed once, at the uncached, cached, or cache-write rate.
    """
    # The API may report a dated snapshot (e.g. "gpt-6-luna-2026-05-18"), so match the
    # longest listed name that the reported model starts with.
    matches = [name for name in PRICES if model == name or model.startswith(name + "-")]
    if not matches:
        return None
    price = PRICES[max(matches, key=len)]

    details = usage.input_tokens_details
    cached = (details.cached_tokens or 0) if details else 0
    cache_write = (getattr(details, "cache_write_tokens", None) or 0) if details else 0
    uncached = usage.input_tokens - cached - cache_write

    input_multiplier, output_multiplier = 1.0, 1.0
    if usage.input_tokens > LONG_PROMPT_THRESHOLD:
        input_multiplier, output_multiplier = 2.0, 1.5

    return (
        (uncached * price["input"] + cached * price["cached"] + cache_write * price["cache_write"])
        * input_multiplier
        + usage.output_tokens * price["output"] * output_multiplier
    ) / 1_000_000


def parse_args():
    parser = argparse.ArgumentParser(
        description="Send a prompt and attached files (PDFs and images) to an OpenAI model "
        "through the Responses API (no tools)."
    )
    parser.add_argument(
        "--prompt-file",
        type=Path,
        required=True,
        help="Path to a .txt file containing the prompt",
    )
    parser.add_argument(
        "--file",
        type=Path,
        nargs="+",
        required=True,
        help="PDF or image files (.png, .jpg, .gif, .webp) to attach, "
        "or folders whose supported files should all be attached",
    )
    return parser.parse_args()


def collect_files(paths):
    """Expand folders into their supported files (sorted by name) and check every file."""
    files = []
    for path in paths:
        if path.is_dir():
            for p in sorted(path.iterdir()):
                if p.suffix.lower() in MEDIA_TYPES:
                    files.append(p)
                elif p.is_file() and not p.name.startswith("."):
                    print(f"Skipped (not a PDF or image): {p}")
        elif path.is_file():
            if path.suffix.lower() not in MEDIA_TYPES:
                sys.exit(f"Can't attach this file type: {path}")
            files.append(path)
        else:
            sys.exit(f"Not found: {path}")
    if not files:
        sys.exit("No PDFs or images found to attach.")

    pdf_bytes = sum(p.stat().st_size for p in files if p.suffix.lower() == ".pdf")
    if pdf_bytes > MAX_PDF_BYTES_TOTAL:
        sys.exit("The attached PDFs are over the API's 50 MB combined limit.")
    return files


def file_items(path):
    """Input items that attach one file, labelled with its file name."""
    media_type = MEDIA_TYPES[path.suffix.lower()]
    data = base64.b64encode(path.read_bytes()).decode("utf-8")
    data_url = f"data:{media_type};base64,{data}"

    if media_type == "application/pdf":
        # PDFs carry their file name in the filename field
        return [{"type": "input_file", "filename": path.name, "file_data": data_url}]

    # Image items have no file name field, so a short text label names the file
    return [
        {"type": "input_text", "text": f"File: {path.name}"},
        {"type": "input_image", "image_url": data_url},
    ]


def main():
    args = parse_args()
    prompt = args.prompt_file.read_text(encoding="utf-8").strip()
    files = collect_files(args.file)

    # Attached files first, then the prompt text, all in one user message
    content = []
    for p in files:
        content.extend(file_items(p))
    content.append({"type": "input_text", "text": prompt})

    OUTPUT_DIR.mkdir(exist_ok=True)
    timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    output_path = OUTPUT_DIR / f"response_api_{timestamp}.txt"

    # Reads OPENAI_API_KEY from the environment. The long timeout leaves room
    # for reasoning on large inputs.
    client = OpenAI(timeout=1800)

    with open(output_path, "w", encoding="utf-8") as f:
        # Header: record which prompt and files produced this output
        f.write(f"Prompt file: {args.prompt_file}\n")
        f.write(f"Attached files: {', '.join(str(p) for p in files)}\n")
        f.write(f"Requested model: {MODEL}\n")
        f.write(
            f"Settings: max_output_tokens={MAX_OUTPUT_TOKENS}, no tools, store=False, "
            "other settings default\n"
        )
        f.write(f"Prompt:\n{prompt}\n")
        f.write("=" * 60 + "\n\n")
        f.flush()

        start = time.perf_counter()
        try:
            response = client.responses.create(
                model=MODEL,
                max_output_tokens=MAX_OUTPUT_TOKENS,
                store=False,  # don't keep the response on OpenAI's side; every run starts fresh
                input=[{"role": "user", "content": content}],
            )
        except openai.APIStatusError as e:
            # Never store a failed run: remove the file this run started
            f.close()
            output_path.unlink(missing_ok=True)
            sys.exit(f"Run discarded: HTTP {e.status_code}: {e.message} (request ID {e.request_id}). Nothing was saved.")
        except openai.APIConnectionError as e:
            f.close()
            output_path.unlink(missing_ok=True)
            sys.exit(f"Run discarded: could not reach the API: {e}. Nothing was saved.")
        elapsed = time.perf_counter() - start

        # The model's reply (and any refusal)
        for item in response.output:
            if item.type != "message":
                continue
            for part in item.content:
                if part.type == "output_text":
                    f.write(part.text + "\n")
                elif part.type == "refusal":
                    f.write(f"[Refusal] {part.refusal}\n")

        # Run details
        usage = response.usage
        f.write("\n" + "=" * 60 + "\n")
        f.write(f"Model (as reported by API): {response.model}\n")
        f.write(f"Status: {response.status}\n")
        if response.incomplete_details:
            f.write(f"Incomplete reason: {response.incomplete_details.reason}\n")
        if response.error:
            f.write(f"Response error: {response.error.code}: {response.error.message}\n")
        if response.reasoning and response.reasoning.effort:
            f.write(f"Reasoning effort (as reported by API): {response.reasoning.effort}\n")
        f.write(f"Input tokens: {usage.input_tokens}\n")
        if usage.input_tokens_details and usage.input_tokens_details.cached_tokens:
            f.write(f"  of which cached: {usage.input_tokens_details.cached_tokens}\n")
        f.write(f"Output tokens (includes reasoning): {usage.output_tokens}\n")
        if usage.output_tokens_details:
            f.write(f"  of which reasoning: {usage.output_tokens_details.reasoning_tokens}\n")
        f.write(f"Response time: {elapsed:.1f} s\n")
        f.write(f"Response ID: {response.id}\n")
        f.write(f"Request ID: {response._request_id}\n")

        cost = estimate_cost(response.model, usage)
        if cost is None:
            f.write(f"Estimated cost: unknown (no price listed for {response.model})\n")
        else:
            f.write(
                f"Estimated cost: ${cost:.4f} (at list prices; check the OpenAI dashboard "
                "for the billed amount)\n"
            )

    print(f"Output saved to {output_path}")


if __name__ == "__main__":
    main()
