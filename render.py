#!/usr/bin/env python3
"""Render a recorded take of film.html to an MP4 with the recorded voice.

  python render.py take.json [take.webm] [-o out.mp4] [--fps 30] [--from S] [--to S]

The take JSON (saved by film.html) lists when each shot started; the render replays it
frame by frame, so the video matches what was on screen while you were talking.
Needs: pip install playwright; a Chromium; ffmpeg.
"""
import argparse, json, pathlib, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('take'); ap.add_argument('audio', nargs='?')
ap.add_argument('-o', '--out', default='film.mp4')
ap.add_argument('--fps', type=float, default=30)
ap.add_argument('--from', dest='t0', type=float, default=0)
ap.add_argument('--to', dest='t1', type=float)
ap.add_argument('--width', type=int, default=1920); ap.add_argument('--height', type=int, default=1080)
ap.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
a = ap.parse_args()

data = json.loads(pathlib.Path(a.take).read_text())
take, end = data['take'], data.get('end') or data['take'][-1]['t'] + 10
t1 = min(a.t1, end) if a.t1 else end
frames = int((t1 - a.t0) * a.fps)
page_url = (pathlib.Path(__file__).parent / 'film.html').resolve().as_uri() + '?render'

video = pathlib.Path(a.out).with_suffix('.silent.mp4')
ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', str(a.fps), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', str(video)],
                      stdin=subprocess.PIPE)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=a.chromium,
                          args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': a.width, 'height': a.height})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(page_url)
    pg.wait_for_function('window.film && film.ready', timeout=60000)
    pg.evaluate('t => window.__take = t', take)
    for i in range(frames):
        T = a.t0 + i / a.fps
        pg.evaluate('T => film.frame(window.__take, T)', T)
        ff.stdin.write(pg.screenshot(type='jpeg', quality=95))
        if i % 30 == 0: print(f'\rframe {i}/{frames}  ({T:.1f}s)', end='', file=sys.stderr, flush=True)
    b.close()
ff.stdin.close(); ff.wait()
print(file=sys.stderr)
if errors: print('page errors:', errors, file=sys.stderr)

if a.audio:
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(video), '-ss', str(a.t0), '-t', str(t1 - a.t0), '-i', a.audio,
                    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', a.out], check=True)
    video.unlink()
else:
    video.rename(a.out)
print('wrote', a.out)
