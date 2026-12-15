"""Four tone classes. Gains are applied before the decoder, never to the output audio."""

import numpy as np

tones = "xfrv"
arrows = "→↗↓↘"
Q = np.linspace(0.06, 0.94, 13)
