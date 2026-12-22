/* ==== SCENES: the painted places. Pictures: assets/scenes/<id>/<layer>.png, 480x270, back to front ====
   ground: y of the line characters stand on. par: how far each layer moves with the camera (0 = never, 1 = with the characters).
   ambient: particles in the air. top, bottom: colours that continue the picture above and below. */
'use strict';
const SCENE_ART = {
  meadow1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "petals", "top": "#3f6fc4", "bottom": "#5ba34c", "glow": "#ffe9b0"},
  neon1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "rain", "top": "#17103a", "bottom": "#2a2258", "glow": "#ff9ed0"}
};
