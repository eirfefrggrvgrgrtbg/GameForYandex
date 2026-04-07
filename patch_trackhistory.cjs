const fs = require('fs');
let content = fs.readFileSync('src/panels/TrackHistoryPanel.ts', 'utf8');

// Replace width-based positioning with safe cw and cx
content = content.replace(/const \{ width, height \} = this\.cameras\.main;/,
`const { width, height } = this.cameras.main;
    const cw = Math.min(width - 16, 600);
    const cx = (width - cw) / 2;`);

// Background
content = content.replace(/this\.add\.rectangle\(0, 0, width, height, 0x050510\)\.setOrigin\(0\);\n    this\.add\.rectangle\(width \/ 2, 0, width, 4, 0x8844ff\)\.setOrigin\(0\.5, 0\);/g,
`this.add.rectangle(0, 0, width, height, 0x050510, 0.8).setOrigin(0);
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0510, 0x1f0f33, 0x180b29, 0x05020a, 1);
    bg.fillRect(0, 0, width, height);`);

// Close text
content = content.replace(/this\.add\.text\(width - 16, 14,/g, "this.add.text(cx + cw - 16, 14,");

// best song
content = content.replace(/this\.add\.rectangle\(width \/ 2, 56, width - 16, 44, 0x111122\)\.setOrigin\(0\.5\)/g,
`this.add.rectangle(width / 2, 56, cw, 44, 0x111122).setOrigin(0.5)`);

content = content.replace(/this\.add\.text\(width - 16, 58,/g, "this.add.text(cx + cw - 8, 58,");

// list rows
content = content.replace(/this\.add\.rectangle\(width \/ 2, y \+ rowH \/ 2 - 4, width - 16, rowH - 6,/g,
`this.add.rectangle(width / 2, y + rowH / 2 - 4, cw, rowH - 6,`);

// texts in list
content = content.replace(/this\.add\.text\(width - 14, y \+ 8,/g, "this.add.text(cx + cw - 6, y + 8,");
content = content.replace(/this\.add\.text\(width - 14, y \+ 26,/g, "this.add.text(cx + cw - 6, y + 26,");
content = content.replace(/this\.add\.text\(width - 14, y \+ 46,/g, "this.add.text(cx + cw - 6, y + 46,");

// Text that starts from the left (x = 14) should start from cx + 6:
content = content.replace(/this\.add\.text\(14,/g, "this.add.text(cx + 6,");

fs.writeFileSync('src/panels/TrackHistoryPanel.ts', content);
