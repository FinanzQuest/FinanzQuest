#!/usr/bin/env python3
"""Synthesise the UI sounds into public/sounds/*.ogg (needs ffmpeg on PATH)."""
import math
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

RATE = 44100
PEAK = 0.35
OUT = Path(__file__).resolve().parent.parent / "public" / "sounds"


def tone(freq, dur, start=0.0, vol=1.0, harm=0.3):
    """Sine plus a soft octave overtone with attack/release: (start, samples)."""
    n = int(dur * RATE)
    att = int(min(0.01, dur / 4) * RATE)
    rel = int(min(0.12, dur / 2) * RATE)
    s = []
    for i in range(n):
        env = min(1.0, i / max(att, 1), (n - i) / max(rel, 1))
        t = i / RATE
        v = math.sin(2 * math.pi * freq * t) + harm * math.sin(4 * math.pi * freq * t)
        s.append(v * env * vol)
    return start, s


def mix(parts):
    total = max(int(st * RATE) + len(s) for st, s in parts)
    buf = [0.0] * total
    for st, s in parts:
        o = int(st * RATE)
        for i, v in enumerate(s):
            buf[o + i] += v
    m = max(abs(v) for v in buf) or 1.0
    return [v / m * PEAK for v in buf]


SOUNDS = {
    "buy": [tone(659.25, 0.16), tone(987.77, 0.34, 0.12)],
    "sell": [tone(493.88, 0.16, harm=0.1), tone(329.63, 0.34, 0.12, harm=0.1)],
    "lesson_complete": [
        tone(f, 0.28 if i < 3 else 0.5, i * 0.11)
        for i, f in enumerate([523.25, 659.25, 783.99, 1046.5])
    ],
    "lesson_wrong": [tone(196.0, 0.22, harm=0.05), tone(174.61, 0.28, 0.08, harm=0.05)],
    "reward": [
        tone(f, 0.22, i * 0.07, vol=1.0 - i * 0.08, harm=0.5)
        for i, f in enumerate([1318.5, 1568.0, 2093.0, 1760.0, 2637.0, 3135.9])
    ],
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, parts in SOUNDS.items():
            wav = Path(tmp) / f"{name}.wav"
            data = mix(parts)
            with wave.open(str(wav), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(RATE)
                w.writeframes(b"".join(struct.pack("<h", int(v * 32767)) for v in data))
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                    "-ac", "1", "-c:a", "libvorbis", "-q:a", "2",
                    str(OUT / f"{name}.ogg"),
                ],
                check=True,
            )
            print(name, f"{len(data) / RATE:.2f}s")


if __name__ == "__main__":
    main()
