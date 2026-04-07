const fs = require('fs');
let content = fs.readFileSync('src/panels/SkillsPanel.ts', 'utf8');

// Inside keys.forEach
content = content.replace(/keys\.forEach\(\(key\) => \{/, 
`const cw = Math.min(width - 30, 600);
    const cx = (width - cw) / 2;

    keys.forEach((key) => {`);

// Replaces inside the loop
content = content.replace(/15/g, 'cx');
content = content.replace(/width - 30/g, 'cw');
content = content.replace(/width - 130/g, '(cw - 100)');
// cx replaces 15. The original code says `15, currentY`. Now it is `cx, currentY`.
// Width - 30 was replaced by `cw`.
// Left items: `30` -> `cx + 15`. Right items: `width - 85` -> `cx + cw - 70`. `width - 57` -> `cx + cw - 42`.
// Because we already replaced `width - 30` with `cw`, the variable `width` wasn't modified directly if it is isolated like `width - 85`.

// Wait, a better approach is to substitute all references to `width - ` with `cx + cw - `.
// No, the total width is `cw`, and it's positioned at `cx`. So its right edge is `cx + cw`.
// Old right edge was `width - 15`. 
// Left edge was `15`. Width was `width - 30`.
// So `30` from left is `cx + 15`.
// `width - 30` (used for right alignment) is `cx + cw - 15`.
// `width - 85` is `cx + cw - 70`.
// `width - 57` is `cx + cw - 42`.

