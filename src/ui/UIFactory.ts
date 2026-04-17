import Phaser from 'phaser';
import { RS } from './ResponsiveScale';
import { I18n } from '../i18n/I18n';

export class UIFactory {

  static getLayout(scene: Phaser.Scene) {
    const w = scene.cameras.main.width;
    const h = scene.cameras.main.height;
    const cardW = RS.contentW(w);
    const startX = RS.contentX(w);
    return { width: w, height: h, cardWidth: cardW, startX, centerX: w / 2, centerY: h / 2 };
  }

  static createModalBackground(scene: Phaser.Scene, width: number, height: number) {
    const bg = scene.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0);
    bg.setInteractive(); // Block clicks through to hub
    
    const bgGraphics = scene.add.graphics();
    bgGraphics.fillGradientStyle(0x0a0510, 0x1f0f33, 0x180b29, 0x05020a, 1);
    bgGraphics.fillRect(0, 0, width, height);
    scene.add.rectangle(0, 0, width, height, 0x000000, 0.4).setOrigin(0);
    
    return { bg, bgGraphics };
  }

  static createHeader(scene: Phaser.Scene, title: string, width: number) {
    const height = scene.cameras.main.height;
    const fs = RS.titleFs(width);
    const style = {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
      fontSize: `${fs}px`,
      color: '#e0aaff',
      fontStyle: 'bold',
      wordWrap: { width: width - RS.sidePad(width) * 2 } as Phaser.Types.GameObjects.Text.TextWordWrap,
    };
    return scene.add.text(width / 2, RS.panelHeaderY(height), title.toUpperCase(), style).setOrigin(0.5);
  }

  static createCloseButton(scene: Phaser.Scene, width: number, height: number, label: string = I18n.t('ЗАКРЫТЬ'), onClick: () => void) {
    const fontSize = RS.buttonFs(width);
    const buttonPaddingY = Phaser.Math.Clamp(Math.round(height * 0.016), 10, 16);
    const buttonPaddingX = Phaser.Math.Clamp(Math.round(width * 0.06), 24, 56);
    const btnY = RS.closeBtnY(height);

    const closeBtn = scene.add.text(width / 2, btnY, label, {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${fontSize}px`, color: '#ffffff', fontStyle: 'bold',
      backgroundColor: '#3a0ca3', padding: { x: buttonPaddingX, y: buttonPaddingY }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

    closeBtn.on('pointerover', () => closeBtn.setBackgroundColor('#7209b7'));
    closeBtn.on('pointerout', () => closeBtn.setBackgroundColor('#3a0ca3'));
    closeBtn.on('pointerdown', () => {
      scene.tweens.add({
        targets: closeBtn, scale: 0.95, yoyo: true, duration: 100, onComplete: onClick
      });
    });

    return closeBtn;
  }
  
  static createActionCard(
    scene: Phaser.Scene, x: number, y: number, width: number, height: number,
    icon: string, title: string, desc: string, stats: string,
    isLocked: boolean = false, onClick?: () => void
  ) {
    const container = scene.add.container(x, y);
    const scW = scene.cameras.main.width;
    const pad = RS.cardPad(scW);
    const iconAreaW = Phaser.Math.Clamp(Math.round(width * 0.14), 40, 64);
    const iconX = Math.round(iconAreaW / 2);
    const titleX = iconAreaW + pad;
    const titleFont = RS.bodyFs(scW);
    const descFont = RS.captionFs(scW);
    const statsFont = RS.tinyFs(scW);
    const rad = RS.radius(scW);
    const wrapW = Math.max(60, width - titleX - pad);
    
    const cardBg = scene.add.graphics();
    cardBg.fillStyle(0x1a1525, isLocked ? 0.4 : 0.85);
    cardBg.fillRoundedRect(0, 0, width, height, rad);
    
    if (!isLocked) {
      cardBg.lineStyle(1, 0x9d4edd, 0.4);
      cardBg.strokeRoundedRect(0, 0, width, height, rad);
    }

    // Icon
    const iconTx = scene.add.text(iconX, height / 2, icon, { fontSize: `${Phaser.Math.Clamp(Math.round(height * 0.3), 22, 34)}px` }).setOrigin(0.5);
    
    // Title
    const titleTx = scene.add.text(titleX, height * 0.22, title, {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${titleFont}px`, color: isLocked ? '#777' : '#fff', fontStyle: 'bold',
      wordWrap: { width: wrapW }, maxLines: 1,
    }).setOrigin(0, 0.5);

    // Description
    const descTx = scene.add.text(titleX, height * 0.5, desc, {
      fontFamily: 'Arial', fontSize: `${descFont}px`, color: '#a39bc5',
      wordWrap: { width: wrapW }, maxLines: 1,
    }).setOrigin(0, 0.5);

    // Stats
    const statsTx = scene.add.text(titleX, height * 0.78, stats, {
      fontFamily: 'monospace', fontSize: `${statsFont}px`, color: isLocked ? '#555566' : '#88ffaa',
      wordWrap: { width: wrapW }, maxLines: 1,
    }).setOrigin(0, 0.5);

    container.add([cardBg, iconTx, titleTx, descTx, statsTx]);

    if (!isLocked && onClick) {
      const zone = scene.add.zone(0, 0, Math.max(width, 180), Math.max(height, RS.minTouch())).setOrigin(0).setInteractive({ useHandCursor: true });
      
      zone.on('pointerover', () => {
         cardBg.clear();
         cardBg.fillStyle(0x2a223a, 0.95);
         cardBg.fillRoundedRect(0, 0, width, height, rad);
         cardBg.lineStyle(1, 0xe0aaff, 0.8);
         cardBg.strokeRoundedRect(0, 0, width, height, rad);
      });

      zone.on('pointerout', () => {
         cardBg.clear();
         cardBg.fillStyle(0x1a1525, 0.85);
         cardBg.fillRoundedRect(0, 0, width, height, rad);
         cardBg.lineStyle(1, 0x9d4edd, 0.4);
         cardBg.strokeRoundedRect(0, 0, width, height, rad);
      });

      zone.on('pointerdown', onClick);

      container.add(zone);
    }

    return container;
  }
  
  static createToast(scene: Phaser.Scene, x: number, y: number, message: string, isError: boolean = false) {
    const displayMessage = I18n.translateText(message);
    const color = isError ? '#ff5555' : '#00ff88';
    const bg = isError ? 0x440000 : 0x004422;
    const scW = scene.cameras.main.width;
    const fs = RS.captionFs(scW);
    
    const container = scene.add.container(x, y);
    
    const textConfig = { fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${fs}px`, fontStyle: 'bold', color: color };
    const textObj = scene.add.text(0, 0, displayMessage, textConfig).setOrigin(0.5);
    
    const bgRect = scene.add.graphics();
    bgRect.fillStyle(bg, 0.9);
    bgRect.fillRoundedRect(-textObj.width/2 - 15, -textObj.height/2 - 10, textObj.width + 30, textObj.height + 20, 8);
    bgRect.lineStyle(1, isError ? 0xff5555 : 0x00ff88, 0.5);
    bgRect.strokeRoundedRect(-textObj.width/2 - 15, -textObj.height/2 - 10, textObj.width + 30, textObj.height + 20, 8);
    
    container.add([bgRect, textObj]);
    container.setDepth(200);
    
    container.setAlpha(0);
    container.y += 20;
    
    scene.tweens.add({ targets: container, alpha: 1, y: container.y - 20, duration: 200, ease: 'Out' });
    scene.tweens.add({ targets: container, alpha: 0, delay: 2000, duration: 500, onComplete: () => container.destroy() });
    
    return container;
  }

  static createFeedbackToast(scene: Phaser.Scene, x: number, y: number, mainText: string, subText: string, isError: boolean = false) {
    const displayMainText = I18n.translateText(mainText);
    const displaySubText = I18n.translateText(subText);
    const color = isError ? '#ff4081' : '#00e676';
    const bg = isError ? 0x330011 : 0x051a1a;
    const subColor = isError ? '#ff80ab' : '#b2dfdb';
    const scW = scene.cameras.main.width;
    const mainFs = RS.bodyFs(scW);
    const subFs = RS.captionFs(scW);
    const maxW = Math.min(scW - 40, 360);
    
    const container = scene.add.container(x, y);
    
    const mainTx = scene.add.text(0, -10, displayMainText.toUpperCase(), {
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: `${mainFs}px`, fontStyle: 'bold', color: color,
      wordWrap: { width: maxW }, align: 'center',
    }).setOrigin(0.5);
    
    const subTx = scene.add.text(0, mainTx.height, displaySubText, {
      fontFamily: 'Arial', fontSize: `${subFs}px`, fontStyle: 'italic', color: subColor,
      wordWrap: { width: maxW, useAdvancedWrap: true }, align: 'center'
    }).setOrigin(0.5);
    
    const w = Math.max(mainTx.width, subTx.width) + 50;
    const h = mainTx.height + subTx.height + 36;

    const bgRect = scene.add.graphics();
    bgRect.fillStyle(bg, 0.95);
    bgRect.fillRoundedRect(-w/2, -h/2, w, h, 14);
    bgRect.lineStyle(1.5, isError ? 0xff4081 : 0x00e676, 0.8);
    bgRect.strokeRoundedRect(-w/2, -h/2, w, h, 14);
    
    container.add([bgRect, mainTx, subTx]);
    container.setDepth(200);
    
    container.setAlpha(0);
    container.y += 20;
    
    scene.tweens.add({ targets: container, alpha: 1, y: container.y - 20, duration: 300, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: container, alpha: 0, delay: 2800, duration: 600, onComplete: () => container.destroy() });
    
    return container;
  }
}
