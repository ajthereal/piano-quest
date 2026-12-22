/* ==== SCENES: the painted places. Pictures: assets/scenes/<id>/<layer>.png, 480x270, back to front ====
   ground: y of the line characters stand on. par: how far each layer moves with the camera (0 = never, 1 = with the characters).
   ambient: particles in the air. top, bottom: colours that continue the picture above and below. */
'use strict';
const SCENE_ART = {
  bamboo1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "petals", "top": "#2b2a6c", "bottom": "#7c566e", "glow": "#ffc48a"},
  bamboo2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "leaves", "top": "#5f9a78", "bottom": "#2d5c44", "glow": "#e4f7a8"},
  bamboo3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "petals", "top": "#1a1f4b", "bottom": "#32345a", "glow": "#c8c4ff"},
  coast1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": null, "top": "#2f4c9c", "bottom": "#b47064", "glow": "#ffd08a"},
  coast2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "confetti", "top": "#2c74d0", "bottom": "#c09a88", "glow": "#fff2c0"},
  coast3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "bubbles", "top": "#a8f3e9", "bottom": "#7c80a0", "glow": "#90f8e8"},
  meadow1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "petals", "top": "#3f6fc4", "bottom": "#5ba34c", "glow": "#ffe9b0"},
  meadow2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "fireflies", "top": "#2b6355", "bottom": "#3d763f", "glow": "#d8f59a"},
  meadow3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "dust", "top": "#24234a", "bottom": "#38375a", "glow": "#8ff0ff"},
  neon1: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "rain", "top": "#17103a", "bottom": "#2a2258", "glow": "#ff9ed0"},
  neon2: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "dust", "top": "#3a1b36", "bottom": "#442234", "glow": "#ffc878"},
  neon3: {"ground": 208, "layers": ["sky", "far", "mid", "near", "fg"], "par": [0, 0.2, 0.5, 1, 1.3], "ambient": "stars", "top": "#0a0c30", "bottom": "#383260", "glow": "#c8a8ff"}
};
