#!/usr/bin/env python3
"""Voice lines and final audio track for the explainer videos.

  tts.py speak <model.onnx> <lines.json> <outdir>   -> writes l<N>.wav, prints durations as JSON
  tts.py mix <placements.json> <out.wav>            -> places the lines on one track
"""
import json, sys, wave, array


def speak_kokoro(model, lines_file, outdir):
    import os
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(model, os.path.join(os.path.dirname(model), "voices-v1.0.bin"))
    name = os.environ.get("HN_VOICE_NAME", "af_heart")
    lang = "en-gb" if name.startswith("b") else "en-us"
    out = []
    for i, text in enumerate(json.load(open(lines_file))):
        audio, rate = k.create(text, voice=name, speed=1.0, lang=lang)
        sf.write(f"{outdir}/l{i}.wav", audio, rate, subtype="PCM_16")
        out.append(len(audio) / rate)
    print(json.dumps(out))


def speak(model, lines_file, outdir):
    if "kokoro" in model.rsplit("/", 1)[-1]:
        return speak_kokoro(model, lines_file, outdir)
    from piper import PiperVoice, SynthesisConfig
    voice = PiperVoice.load(model)
    cfg = SynthesisConfig(length_scale=0.94)
    lines = json.load(open(lines_file))
    out = []
    for i, text in enumerate(lines):
        path = f"{outdir}/l{i}.wav"
        with wave.open(path, "wb") as w:
            voice.synthesize_wav(text, w, syn_config=cfg)
        with wave.open(path, "rb") as r:
            out.append(r.getnframes() / r.getframerate())
    print(json.dumps(out))


def mix(placements_file, out_path):
    job = json.load(open(placements_file))
    rate = None
    track = None
    for p in job["lines"]:
        with wave.open(p["file"], "rb") as r:
            rate = rate or r.getframerate()
            data = array.array("h", r.readframes(r.getnframes()))
        if track is None:
            track = array.array("h", bytes(2 * int(job["total"] * rate + rate)))
        start = int(p["at"] * rate)
        end = min(len(track), start + len(data))
        track[start:end] = data[: end - start]
    track = track[: int(job["total"] * rate)]
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(track.tobytes())


if __name__ == "__main__":
    if sys.argv[1] == "speak":
        speak(*sys.argv[2:5])
    else:
        mix(*sys.argv[2:4])
