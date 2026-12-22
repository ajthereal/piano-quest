/* ==== SCENES: the painted places. Pictures: assets/scenes/<id>/<layer>.png, 480x270, back to front ====
   ground: y of the line characters stand on. par: how far each layer moves with the camera (0 = never, 1 = with the characters).
   ambient: particles in the air. top, bottom: colours that continue the picture above and below. */
'use strict';
const SCENE_ART = {
  arcade1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "bits", "top": "#5458c8", "bottom": "#3c3480", "glow": "#fff4a0"},
  arcade2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "bits", "top": "#050a1e", "bottom": "#163a46", "glow": "#60f0e0"},
  arcade3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "stars", "top": "#1e2448", "bottom": "#282c50", "glow": "#80d8ff"},
  castle1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "rain", "top": "#43286c", "bottom": "#3a2e54", "glow": "#e070d0"},
  castle2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "dust", "top": "#0e0920", "bottom": "#8c80b8", "glow": "#c0a0ff"},
  castle3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "stars", "top": "#1c1137", "bottom": "#23163f", "glow": "#b890ff"},
  frost1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "snow", "top": "#6488c8", "bottom": "#c6d3ee", "glow": "#d8ecff"},
  frost2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "dust", "top": "#181640", "bottom": "#41447c", "glow": "#a8e0ff"},
  frost3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "snow", "top": "#1f1a3e", "bottom": "#403c6a", "glow": "#9cf0d0"},
  meadow1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "petals", "top": "#3f6fc4", "bottom": "#5ba34c", "glow": "#ffe9b0"},
  neon1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "rain", "top": "#17103a", "bottom": "#2a2258", "glow": "#ff9ed0"},
  title: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "petals", "top": "#2c3a82", "bottom": "#285844", "glow": "#ffe4a0"},
  volcano1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "embers", "top": "#23102e", "bottom": "#4f2b44", "glow": "#ff8a40"},
  volcano2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "embers", "top": "#1c0c22", "bottom": "#f37e28", "glow": "#ffa030"},
  volcano3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "embers", "top": "#120820", "bottom": "#3d1639", "glow": "#ff9040"}
};
