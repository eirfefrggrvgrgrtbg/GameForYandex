const fs = require('fs');

const createPatch = (file) => {
  let content = fs.readFileSync(file, 'utf8');

  content = content.replace(/const \{ width, height \} = this\.cameras\.main;/g,
  `const { width, height } = this.cameras.main;
    const cw = Math.min(width - 20, 600);
    const cx = (width - cw) / 2;`);

  // Replace background rect that starts at `0, 0, width, height` -> Keep as is (it dims whole screen)
  // But fix rectangles like `width - 20`
  content = content.replace(/width - 20,/g, `cw,`);
  content = content.replace(/width - 18/g, `cx + cw - 8`);
  content = content.replace(/width - 20/g, `cx + cw`); // be careful if used in `width - 20, y` or `width - 20` width.
  
  // Actually, let's just do targeted replaces.
  fs.writeFileSync(file, content);
};

createPatch('src/panels/TrackBuilderPanel.ts');
