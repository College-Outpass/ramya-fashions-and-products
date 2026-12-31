import math
import os
import subprocess
import wave

import imageio_ffmpeg
import numpy as np

ROOT_DIR = r"d:\Projects\Ramya fashions and products"
VIDEO_IN = os.path.join(ROOT_DIR, "youtube-shorts", "Ramya-Fashions-Soft-Silk-Sarees-SSS-Short.mp4")
VIDEO_TMP = os.path.join(ROOT_DIR, "youtube-shorts", "_tmp_new_music.mp4")
AUDIO_WAV = os.path.join(ROOT_DIR, "youtube-shorts", "_festive_boutique_music.wav")

SR = 44100
DURATION = 176.00  # Exact match to 00:02:56.00 video
BPM = 96.0
BEAT = 60.0 / BPM  # 0.625s per beat
BAR = BEAT * 4     # 2.5s per bar


def karplus_pluck(freq: float, dur: float, brightness: float = 0.52, decay: float = 0.996) -> np.ndarray:
    """Warm sitar/harp-like plucked string via Karplus-Strong synthesis."""
    n_samples = int(round(dur * SR))
    period = max(2, int(round(SR / freq)))
    rng = np.random.default_rng(int(freq * 100) + int(dur * 1000))
    buf = (rng.uniform(-1.0, 1.0, period) * 0.65
           + np.sin(2 * math.pi * np.arange(period) / period) * 0.35)
    out = np.zeros(n_samples, dtype=np.float64)
    idx = 0
    for i in range(n_samples):
        val = buf[idx]
        nxt = buf[(idx + 1) % period]
        out[i] = val
        buf[idx] = decay * (brightness * val + (1.0 - brightness) * nxt)
        idx = (idx + 1) % period
    # Smooth tiny attack & tail
    att = min(int(SR * 0.008), n_samples)
    out[:att] *= np.linspace(0.0, 1.0, att)
    return out


def soft_flute_note(freq: float, dur: float, vib_rate: float = 4.8) -> np.ndarray:
    """Expressive warm bansuri-inspired flute tone with gentle breath & vibrato."""
    n = int(round(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR
    vib = 1.0 + 0.0045 * np.sin(2 * math.pi * vib_rate * t) * np.clip(t / 0.25, 0.0, 1.0)
    phase = np.cumsum(2 * math.pi * freq * vib / SR)
    sig = (
        0.74 * np.sin(phase)
        + 0.17 * np.sin(2.0 * phase)
        + 0.055 * np.sin(3.0 * phase)
    )
    # Soft ADSR envelope
    att = min(int(SR * 0.14), n // 3)
    rel = min(int(SR * 0.24), n // 3)
    env = np.ones(n, dtype=np.float64)
    if att > 0:
        env[:att] = np.sin(np.linspace(0, math.pi / 2, att))
    if rel > 0:
        env[-rel:] = np.cos(np.linspace(0, math.pi / 2, rel))
    # Subtle warm breath
    rng = np.random.default_rng(int(freq * 37))
    breath = rng.normal(0, 0.015, n)
    # Simple moving average low-pass on breath
    k = np.ones(9) / 9.0
    breath = np.convolve(breath, k, mode="same")
    return (sig + breath) * env


def tabla_hit(kind: str = "ge") -> np.ndarray:
    """Soft, tasteful acoustic tabla/dholak-inspired percussion hit."""
    if kind == "ge":
        # Warm low resonant bass (bayan)
        dur = 0.34
        n = int(round(dur * SR))
        t = np.arange(n, dtype=np.float64) / SR
        freq = 102.0 + 48.0 * np.exp(-t * 28.0)
        phase = np.cumsum(2 * math.pi * freq / SR)
        env = (1.0 - np.exp(-t * 110.0)) * np.exp(-t * 9.5)
        return np.sin(phase) * env
    elif kind == "na":
        # Crisp gentle treble tap (dayan)
        dur = 0.18
        n = int(round(dur * SR))
        t = np.arange(n, dtype=np.float64) / SR
        freq = 293.66 * (1.0 + 0.08 * np.exp(-t * 50.0))
        env = (1.0 - np.exp(-t * 220.0)) * np.exp(-t * 18.0)
        return (0.75 * np.sin(2 * math.pi * freq * t)
                + 0.25 * np.sin(2 * math.pi * freq * 2.0 * t)) * env
    else:
        # Soft shaker/ghungroo shimmer
        dur = 0.08
        n = int(round(dur * SR))
        t = np.arange(n, dtype=np.float64) / SR
        rng = np.random.default_rng(123)
        noise = rng.normal(0, 1, n)
        # High-pass feel via diff
        hp = np.diff(noise, prepend=0.0)
        env = (1.0 - np.exp(-t * 300.0)) * np.exp(-t * 42.0)
        return hp * env * 0.22


def add_to_stereo(L: np.ndarray, R: np.ndarray, start_s: float, sig: np.ndarray, amp: float, pan: float = 0.5):
    i0 = int(round(start_s * SR))
    if i0 < 0 or i0 >= len(L):
        return
    i1 = min(len(L), i0 + len(sig))
    ln = i1 - i0
    if ln <= 0:
        return
    L[i0:i1] += sig[:ln] * amp * math.sqrt(1.0 - pan)
    R[i0:i1] += sig[:ln] * amp * math.sqrt(pan)


def build_track(wav_path: str):
    n = int(round(DURATION * SR))
    t = np.arange(n, dtype=np.float64) / SR
    L = np.zeros(n, dtype=np.float64)
    R = np.zeros(n, dtype=np.float64)

    # 1. Lush warm string pad chord progression (Dmaj7 - Bm7 - Gmaj7 - A7sus4)
    chords = [
        [146.83, 220.00, 277.18, 369.99],  # Dmaj7
        [123.47, 185.00, 220.00, 293.66],  # Bm7
        [196.00, 246.94, 293.66, 369.99],  # Gmaj7
        [110.00, 196.00, 220.00, 293.66],  # A7sus4
    ]
    chord_dur = BAR * 2  # 5.0s per chord
    total_chords = int(math.ceil(DURATION / chord_dur))
    for c_idx in range(total_chords):
        st = c_idx * chord_dur
        notes = chords[c_idx % len(chords)]
        seg_dur = min(chord_dur + 1.2, DURATION - st)
        ln = int(round(seg_dur * SR))
        if ln <= 0:
            continue
        lt = np.arange(ln, dtype=np.float64) / SR
        att = min(int(SR * 0.9), ln // 2)
        rel = min(int(SR * 1.1), ln // 2)
        env = np.ones(ln, dtype=np.float64)
        env[:att] = np.sin(np.linspace(0, math.pi / 2, att))
        env[-rel:] = np.cos(np.linspace(0, math.pi / 2, rel))
        pad = np.zeros(ln, dtype=np.float64)
        for f in notes:
            pad += 0.25 * (
                np.sin(2 * math.pi * f * lt)
                + 0.28 * np.sin(2 * math.pi * f * 1.003 * lt)  # subtle stereo chorus warmth
                + 0.14 * np.sin(2 * math.pi * f * 2.0 * lt)
            )
        pad *= env
        add_to_stereo(L, R, st, pad, 0.22, 0.44 if c_idx % 2 == 0 else 0.56)

    # 2. Gentle, joyful harp/sitar-like arpeggio bed
    arp_patterns = [
        [293.66, 369.99, 440.00, 554.37, 440.00, 369.99, 587.33, 440.00],  # Dmaj7
        [246.94, 293.66, 369.99, 440.00, 369.99, 293.66, 493.88, 369.99],  # Bm7
        [196.00, 293.66, 369.99, 493.88, 369.99, 293.66, 587.33, 369.99],  # Gmaj7
        [220.00, 293.66, 392.00, 440.00, 392.00, 293.66, 587.33, 440.00],  # A7sus4
    ]
    # Cache plucked strings for speed
    pluck_cache = {}
    for pat in arp_patterns:
        for f in pat:
            if f not in pluck_cache:
                pluck_cache[f] = karplus_pluck(f, 1.35, brightness=0.55, decay=0.9965)

    step = BEAT * 0.5  # eighth notes (gentle flowing motion)
    total_steps = int(DURATION / step)
    for s_idx in range(total_steps):
        st = s_idx * step
        c_idx = int(st // chord_dur) % len(chords)
        pat = arp_patterns[c_idx]
        f = pat[s_idx % len(pat)]
        vel = 0.14 if s_idx % 2 == 0 else 0.085
        # Soften intro/outro density slightly
        if st < 2.5 or st > DURATION - 4.0:
            vel *= 0.65
        pan = 0.25 + 0.5 * ((s_idx % 4) / 3.0)
        add_to_stereo(L, R, st, pluck_cache[f], vel, pan)

    # 3. Expressive uplifting flute melody (raga-inspired luxury motif)
    # List of (offset_beats, freq, dur_beats) repeating across 16-beat (10s) phrases
    melody_phrase_a = [
        (0.0, 587.33, 1.5), (1.5, 659.25, 0.5), (2.0, 739.99, 2.0),
        (4.5, 659.25, 0.5), (5.0, 587.33, 1.5), (6.5, 554.37, 1.0),
        (8.0, 493.88, 1.5), (9.5, 587.33, 0.5), (10.0, 659.25, 2.0),
        (12.5, 587.33, 1.0), (13.5, 493.88, 1.0), (14.5, 440.00, 1.5),
    ]
    melody_phrase_b = [
        (0.0, 739.99, 1.5), (1.5, 880.00, 0.5), (2.0, 739.99, 1.5), (3.5, 659.25, 0.5),
        (4.0, 587.33, 2.5), (7.0, 493.88, 1.0),
        (8.0, 587.33, 1.5), (9.5, 659.25, 0.5), (10.0, 739.99, 1.5), (11.5, 659.25, 0.5),
        (12.0, 587.33, 3.2),
    ]
    flute_cache = {}
    phrase_len_s = 16.0 * BEAT  # 10.0s
    cur_t = 3.5  # Start gently right as the saree showcase begins
    p_num = 0
    while cur_t < DURATION - 7.0:
        # Leave tasteful breathing room every 3rd phrase
        if p_num % 3 != 2:
            phrase = melody_phrase_a if (p_num % 2 == 0) else melody_phrase_b
            for off_b, f, d_b in phrase:
                nt = cur_t + off_b * BEAT
                nd = d_b * BEAT
                if nt + nd > DURATION - 3.5:
                    continue
                key = (f, round(nd, 2))
                if key not in flute_cache:
                    flute_cache[key] = soft_flute_note(f, nd)
                add_to_stereo(L, R, nt, flute_cache[key], 0.16, 0.52)
        cur_t += phrase_len_s
        p_num += 1

    # 4. Soft tasteful tabla/ghungroo rhythm groove (starts after intro at 5.0s)
    ge = tabla_hit("ge")
    na = tabla_hit("na")
    gh = tabla_hit("gh")
    groove_start = 5.0
    groove_end = DURATION - 6.0
    cur_bar = groove_start
    while cur_bar < groove_end:
        # Gentle Indian 4-beat festive groove: Dha - Ge - Na - TiNa
        add_to_stereo(L, R, cur_bar + 0.0 * BEAT, ge, 0.24, 0.45)
        add_to_stereo(L, R, cur_bar + 0.0 * BEAT, na, 0.11, 0.58)
        add_to_stereo(L, R, cur_bar + 0.5 * BEAT, gh, 0.16, 0.65)
        add_to_stereo(L, R, cur_bar + 1.0 * BEAT, na, 0.12, 0.58)
        add_to_stereo(L, R, cur_bar + 1.5 * BEAT, gh, 0.14, 0.35)
        add_to_stereo(L, R, cur_bar + 2.0 * BEAT, ge, 0.20, 0.45)
        add_to_stereo(L, R, cur_bar + 2.5 * BEAT, gh, 0.16, 0.65)
        add_to_stereo(L, R, cur_bar + 3.0 * BEAT, na, 0.14, 0.58)
        add_to_stereo(L, R, cur_bar + 3.5 * BEAT, na, 0.08, 0.58)
        add_to_stereo(L, R, cur_bar + 3.5 * BEAT, gh, 0.15, 0.35)
        cur_bar += BAR

    # Simple warm stereo delay (echo/reverb richness)
    delay_l = int(SR * 0.28)
    delay_r = int(SR * 0.37)
    L_out = L.copy()
    R_out = R.copy()
    L_out[delay_l:] += R[:-delay_l] * 0.22
    R_out[delay_r:] += L[:-delay_r] * 0.22

    # Master fade-in & fade-out
    fi = int(SR * 1.4)
    fo = int(SR * 3.0)
    fade = np.ones(n, dtype=np.float64)
    fade[:fi] = np.linspace(0.0, 1.0, fi)
    fade[-fo:] = np.linspace(1.0, 0.0, fo)
    L_out *= fade
    R_out *= fade

    stereo = np.stack([L_out, R_out], axis=-1)
    peak = np.max(np.abs(stereo)) + 1e-9
    stereo = stereo / peak * 0.78

    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Generated festive luxury soundtrack: {wav_path}")


def main():
    build_track(AUDIO_WAV)
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        exe, "-y",
        "-i", VIDEO_IN,
        "-i", AUDIO_WAV,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        VIDEO_TMP,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg error:\n{res.stderr}")
    os.replace(VIDEO_TMP, VIDEO_IN)
    if os.path.exists(AUDIO_WAV):
        os.remove(AUDIO_WAV)
    print(f"DONE! Replaced music in {VIDEO_IN} ({os.path.getsize(VIDEO_IN)/(1024*1024):.2f} MB)")


if __name__ == "__main__":
    main()
