const fs = require('fs');
let content = fs.readFileSync('src/ui/UIFactory.ts', 'utf8');

const layoutFunc = `
  static getLayout(scene: Phaser.Scene) {
    const w = scene.cameras.main.width;
    const h = scene.cameras.main.height;
    const cardW = Math.min(w - 40, 600);
    const startX = (w - cardW) / 2;
    return { width: w, height: h, cardWidth: cardW, startX, centerX: w / 2, centerY: h / 2 };
  }
`;
if (!content.includes('getLayout')) {
    content = content.replace('export class UIFactory {', 'export class UIFactory {\n' + layoutFunc);
    fs.writeFileSync('src/ui/UIFactory.ts', content);
}
