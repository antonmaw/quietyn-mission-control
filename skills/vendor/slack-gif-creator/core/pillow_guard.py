"""Guard ImageMath against the Pillow divide overflow on INT32_MIN and -1.

Pillow 13.1.0 is the patched release and is not published yet. This skill does
not call ImageMath, and the guard keeps a later call from crashing the process.
"""
from __future__ import annotations

from PIL import Image, ImageMath

_INT32_MIN = -2147483648
_PATCHED = False


def _sanitize(value):
    if not isinstance(value, Image.Image) or value.mode != "I":
        return value
    extrema = value.getextrema()
    if not extrema or extrema[0] > _INT32_MIN:
        return value
    safe = value.copy()
    pixels = safe.load()
    width, height = safe.size
    for y in range(height):
        for x in range(width):
            if pixels[x, y] == _INT32_MIN:
                pixels[x, y] = _INT32_MIN + 1
    return safe


def install() -> None:
    global _PATCHED
    if _PATCHED:
        return
    original_eval = getattr(ImageMath, "eval", None)
    original_lambda = getattr(ImageMath, "lambda_eval", None)

    if original_eval is not None:
        def safe_eval(expression, _dict=None, **kw):
            source = dict(_dict or {})
            source.update(kw)
            cleaned = {key: _sanitize(item) for key, item in source.items()}
            return original_eval(expression, cleaned)

        ImageMath.eval = safe_eval

    if original_lambda is not None:
        def safe_lambda(expression, **kw):
            cleaned = {key: _sanitize(item) for key, item in kw.items()}
            return original_lambda(expression, **cleaned)

        ImageMath.lambda_eval = safe_lambda

    _PATCHED = True


install()
