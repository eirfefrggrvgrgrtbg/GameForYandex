const fs = require('fs');
let file = 'src/panels/SkillsPanel.ts';
let content = fs.readFileSync(file, 'utf8');

// Insert cw, cx
content = content.replace(/keys\.forEach\(\(key\) => \{/g, 
`const cw = Math.min(width - 30, 600);
    const cx = (width - cw) / 2;
    keys.forEach((key) => {`);

// Box
content = content.replace(/bg\.fillRoundedRect\(15, currentY, width - 30, rowH, 12\);/g, 'bg.fillRoundedRect(cx, currentY, cw, rowH, 12);');
content = content.replace(/bg\.strokeRoundedRect\(15, currentY, width - 30, rowH, 12\);/g, 'bg.strokeRoundedRect(cx, currentY, cw, rowH, 12);');

// Left texts: 30 -> cx + 15
content = content.replace(/this\.add\.text\(30, currentY \+ 15/g, 'this.add.text(cx + 15, currentY + 15');
content = content.replace(/this\.add\.text\(30, currentY \+ 35/g, 'this.add.text(cx + 15, currentY + 35');

// Right texts: width - 30 -> cx + cw - 15
content = content.replace(/this\.add\.text\(width - 30, currentY \+ 15/g, 'this.add.text(cx + cw - 15, currentY + 15');

// Progress bars: 30 -> cx + 15. width - 130 -> cw - 100
content = content.replace(/barBg\.fillRoundedRect\(30, currentY \+ 58, width - 130,/g, 'barBg.fillRoundedRect(cx + 15, currentY + 58, cw - 100,');
content = content.replace(/Math\.max\(8, \(width - 130\) \* pct\)/g, 'Math.max(8, (cw - 100) * pct)');
content = content.replace(/barFill\.fillRoundedRect\(30, currentY \+ 58, fillW,/g, 'barFill.fillRoundedRect(cx + 15, currentY + 58, fillW,');

// XP label: 30 + (width - 130) / 2 -> cx + 15 + (cw - 100) / 2
content = content.replace(/this\.add\.text\(30 \+ \(width - 130\) \/ 2/g, 'this.add.text(cx + 15 + (cw - 100) / 2');

// Train bg: width - 85 -> cx + cw - 70
content = content.replace(/width - 85, currentY \+ 50/g, 'cx + cw - 70, currentY + 50');

// Train icon: width - 57 -> cx + cw - 42
content = content.replace(/width - 57, currentY \+ 62/g, 'cx + cw - 42, currentY + 62');

fs.writeFileSync(file, content);
