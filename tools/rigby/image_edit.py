"""Image edit on OpenRouter with one or more reference images. Usage: gen_refs.py PROMPT_FILE OUT ASPECT REF [REF ...]"""
import base64, json, os, sys, time, urllib.request, urllib.error
prompt_file, out, aspect, refs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
body = {"model": "openai/gpt-image-2.6-sunburst", "prompt": open(prompt_file).read().strip(), "aspect_ratio": aspect, "quality": "high", "n": 1,
        "background": "transparent", "output_format": "png",
        "input_references": [{"type": "image_url", "image_url": {"url": "data:image/png;base64," + base64.b64encode(open(r, "rb").read()).decode()}} for r in refs]}
req = urllib.request.Request("https://openrouter.ai/api/v1/images", data=json.dumps(body).encode(),
    headers={"Authorization": "Bearer " + os.environ["OPENROUTER_API_KEY"], "Content-Type": "application/json"})
t0 = time.time()
try:
    with urllib.request.urlopen(req, timeout=900) as r: data = json.load(r)
except urllib.error.HTTPError as e: data = {"error": e.read().decode(errors="replace")[:400]}
if "error" in data: print(out, "ERROR", data["error"]); sys.exit(1)
im = data["data"][0]
raw = base64.b64decode(im["b64_json"]) if im.get("b64_json") else urllib.request.urlopen(im["url"], timeout=120).read()
open(out, "wb").write(raw); print(out, (data.get("usage") or {}).get("cost"), f"{time.time()-t0:.0f}s")
