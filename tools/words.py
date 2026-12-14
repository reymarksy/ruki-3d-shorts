"""Word timings for captions and shot anchors.
python -I words.py <audio> <out words.json> [--model small] [--script script.txt]
Writes [{"w": word, "s": start, "e": end}, ...]. With --script, the recognised words are replaced by the script's words
(same count needed) so captions use your exact spelling and punctuation."""
import json, subprocess, sys, argparse
import numpy as np
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser(); ap.add_argument('audio'); ap.add_argument('out'); ap.add_argument('--model', default='small'); ap.add_argument('--script')
a = ap.parse_args()
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.audio, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
m = WhisperModel(a.model, device='cpu', compute_type='int8', cpu_threads=6)
segs, _ = m.transcribe(audio, language='en', word_timestamps=True, condition_on_previous_text=False)
words = [{'w': x.word.strip(), 's': round(x.start, 3), 'e': round(x.end, 3)} for s in segs for x in s.words]
if a.script:
    sw = open(a.script, encoding='utf-8').read().split()
    if len(sw) == len(words):
        for w, t in zip(words, sw): w['w'] = t
    else:
        print(f'script has {len(sw)} words, ASR found {len(words)}: keeping ASR spelling', file=sys.stderr)
json.dump(words, open(a.out, 'w', encoding='utf-8'), indent=0)
print(len(words), 'words ->', a.out, '| last word ends', words[-1]['e'] if words else 0)
