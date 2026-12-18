# Lattice shift

An interactive take on the parallelogram argument from 3Blue1Brown's
["This solution defies* expectations"](https://youtu.be/j2OwxOGwadU).

A hexagonal packing of unit circles, slid by a random vector **v**, covers any
given dot with probability π/(2√3) ≈ 90.7% (circle area ÷ area of the
parallelogram spanned by the basis vectors **a** and **b**). With 10 dots the
expected number covered is 9.07 > 9, so some shift must cover all 10.

## Using it

- Tap empty space to add a dot, drag a dot to move it, tap a dot to remove it.
- Drag empty space to slide the circles (this moves **v**), or drag the tip of **v**.
- Scroll or pinch to zoom. Right-drag, middle-drag or shift-drag to pan. **H** hides the controls.
- The parallelogram spanned by the basis vectors is coloured in on the field. Each point
  in it is a shift **v**: red where **v** misses a dot (darker where it misses several),
  yellow where it covers every dot.

Single self-contained `index.html`, no build step.

## The film

`film.html` plays the reply video's shots, one per script line, and records your voice.
Press Space to start (it asks for the microphone), Space for each next line, Backspace to
go back one, Esc to stop. It saves `take-….json` (when each shot started) and `take-….webm`
(your voice) to Downloads.

`render.py` turns a take into a 1080p MP4 by replaying it frame by frame in headless Chromium:

    pip install playwright
    python render.py take-….json take-….webm -o film.mp4

`lattice.js` holds the geometry and drawing shared by both pages.
