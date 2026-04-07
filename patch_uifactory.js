const fs = require('fs');
const file = 'src/ui/UIFactory.ts';
let content = fs.readFileSync(file, 'utf8');

const toastEndIndex = content.lastIndexOf('return container;');
const toastEndBlock = content.indexOf('}', toastEndIndex) + 1;

const newToast = `

  static createFeedbackToast(scene: Phaser.Scene, x: number, y: number, mainText: string, subText: string, isError: boolean = false) {
    const color = isError ? '#ff4081' : '#00e676';
    const bg = isError ? 0x330011 : 0x051a1a;
    const subColor = isError ? '#ff80ab' : '#b2dfdb';
    
    const container = scene.add.container(x, y);
    
    const mainTx = scene.add.text(0, -10, mainText.toUpperCase(), {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: '16px', fontStyle: 'bold', color: color
    }).setOrigin(0.5);
    
    const subTx = scene.add.text(0, 14, subText, {
      fontFamily: 'Arial', fontSize: '12px', fontStyle: 'italic', color: subColor,
      wordWrap: { width: 280, useAdvancedWrap: true }, align: 'center'
    }).setOrigin(0.5);
    
    const w = Math.max(mainTx.width, subTx.width) + 50;
    const h = mainTx.height + subTx.height + 36;

    const bgRect = scene.add.graphics();
    bgRect.fillStyle(bg, 0.95);
    bgRect.fillRoundedRect(-w/2, -h/2, w, h, 14);
    bgRect.lineStyle(1.5, isError ? 0xff4081 : 0x00e676, 0.8);
    bgRect.strokeRoundedRect(-w/2, -h/2, w, h, 14);
    
    container.add([bgRect, mainTx, subTx]);
    
    container.setAlpha(0);
    container.y += 20;
    
    scene.tweens.add({ targets: container, alpha: 1, y: container.y - 20, duration: 300, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: container, alpha: 0, delay: 2800, duration: 600, onComplete: () => container.destroy() });
    
    return container;
  }
`;

content = content.slice(0, toastEndBlock) + newToast + content.slice(toastEndBlock);
fs.writeFileSync(file, content);
