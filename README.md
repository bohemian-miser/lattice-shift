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
