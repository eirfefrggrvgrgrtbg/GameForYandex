const fs = require('fs');
let file = 'src/panels/TrackReleasePanel.ts';
let c = fs.readFileSync(file, 'utf8');

c = c.replace(/const cw = Math\.min\(cw, 600\);\n    const cx = \(width - cw\) \/ 2;/g,
`const cw = Math.min(width - 20, 600);
    const cx = (width - cw) / 2;`);

c = c.replace(/width \* 0\.28/g, 'width / 2 - cw / 4');
c = c.replace(/width \* 0\.72/g, 'width / 2 + cw / 4');
c = c.replace(/width - 30/g, 'cw');
c = c.replace(/width - 20/g, 'cw');

fs.writeFileSync(file, c);
