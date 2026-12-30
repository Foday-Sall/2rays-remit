import sys, glob, os, collections
from PIL import Image, ImageDraw
root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
steps = collections.defaultdict(dict)
for p in sorted(glob.glob(f"{root}/*/shots/*.png") + glob.glob(f"{root}/*/maestro-tests/*/tour/takeScreenshot/out/shots/*.png")):
    steps[os.path.basename(p)[:-4]][p.split("/")[1].replace("device-", "")] = p
H, notes = 800, []
for step, devs in sorted(steps.items()):
    ims = []
    for dev, p in sorted(devs.items()):
        try:
            im = Image.open(p).convert("RGB"); im.load()
        except Exception:
            notes.append(f"unreadable screenshot: {step} on {dev}"); continue
        im = im.resize((int(im.width * H / im.height), H))
        px = list(im.convert("L").resize((48, 48)).getdata())
        if max(px) - min(px) < 6:
            notes.append(f"uniform colour (blank?): {step} on {dev}")
        ims.append((dev, im))
    if not ims: continue
    sheet = Image.new("RGB", (sum(i.width for _, i in ims) + 20 * (len(ims) + 1), H + 60), "#e5e7eb")
    d, x = ImageDraw.Draw(sheet), 20
    for dev, im in ims:
        sheet.paste(im, (x, 50)); d.text((x, 18), dev, fill="#111"); x += im.width + 20
    sheet.save(f"{out}/{step}.png")
missing = [f for f in glob.glob(f"{root}/*") if not glob.glob(f + "/maestro-tests/*/tour/takeScreenshot/out/shots/03-sign-in.png")]
notes += [f"never reached sign-in: {os.path.basename(m)}" for m in missing]
open(f"{out}/notes.txt", "w").write("\n".join(notes) or "no automatic problems found")
print("\n".join(notes) or "no automatic problems found")
