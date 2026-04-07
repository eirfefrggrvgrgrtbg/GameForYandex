const fs = require('fs');

function patchBuilder() {
  let file = 'src/panels/TrackBuilderPanel.ts';
  let c = fs.readFileSync(file, 'utf8');

  // Insert cw and cx
  c = c.replace(/const \{ width, height \} = this\.cameras\.main;\n/g, 
  `const { width, height } = this.cameras.main;
    const cw = Math.min(width - 20, 600);
    const cx = (width - cw) / 2;
`);

  // Replace background rects of rows
  c = c.replace(/this\.add\.rectangle\(width \/ 2, ([^\n]+), width - 20, (rowH - 8|90)/g, 
    `this.add.rectangle(width / 2, $1, cw, $2`);

  // Replace text aligned to the right (width - 18)
  c = c.replace(/this\.add\.text\(width - 18, (y|yPos)/g, 
    `this.add.text(cx + cw - 8, $1`);

  fs.writeFileSync(file, c);
}

function patchRelease() {
  let file = 'src/panels/TrackReleasePanel.ts';
  if (!fs.existsSync(file)) return;
  let c = fs.readFileSync(file, 'utf8');

  c = c.replace(/const \{ width, height \} = this\.cameras\.main;/g, 
  `const { width, height } = this.cameras.main;
    const cw = Math.min(width - 40, 600);
    const cx = (width - cw) / 2;`);

  c = c.replace(/width - 40/g, 'cw');
  // Be careful with buttons and other things that rely on center, width/2 works automatically!
  fs.writeFileSync(file, c);
}

patchBuilder();
patchRelease();
