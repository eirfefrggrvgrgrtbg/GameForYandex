import Phaser from 'phaser';
import { SaveLoadService } from '../core/SaveLoadService';
import { GameStateManager } from '../core/GameStateManager';
import { CutsceneManager } from '../narrative/CutsceneManager';

export default class MainMenuScene extends Phaser.Scene {
  private resizeBound = false;

  constructor() {
    super('MainMenuScene');
  }

  init() {
    this.resizeBound = false;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const buttonWidth = Phaser.Math.Clamp(Math.round(width * 0.72), 250, 420);
    const buttonHeight = Phaser.Math.Clamp(Math.round(height * 0.075), 56, 78);

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      });
    }

    // 1. Atmospheric Background
    this.createAtmosphericBackground(width, height);

    // 2. Logo & Subtitle
    this.createLogo(width, height);

    // 3. Check for existing save
    const hasSave = !!SaveLoadService.load('player_save');

    // 4. Buttons
    const startY = height * 0.56;
    const spacing = buttonHeight + Math.round(height * 0.024);

    if (hasSave) {
      this.createGlassButton(width / 2, startY, buttonWidth, buttonHeight, 'ПРОДОЛЖИТЬ', 0x9d4edd, true, () => {
        this.scene.start('HubScene');
      });
      this.createGlassButton(width / 2, startY + spacing, buttonWidth, buttonHeight, 'НАЧАТЬ ЗАНОВО', 0xffffff, false, () => {
        localStorage.removeItem('musicloud_player_save');
        GameStateManager.getInstance().resetForNewGame();
        this.showNameInputOverlay();
      });
      this.createGlassButton(width / 2, startY + spacing * 2, buttonWidth, buttonHeight, 'СУПЕР ПРЕДЛОЖЕНИЕ', 0xffd700, false, () => {
        this.showDonateOverlay();
      });
    } else {
      this.createGlassButton(width / 2, startY, buttonWidth, buttonHeight, 'НАЧАТЬ КАРЬЕРУ', 0x9d4edd, true, () => {
        GameStateManager.getInstance().resetForNewGame();
        this.showNameInputOverlay();
      });
      this.createGlassButton(width / 2, startY + spacing, buttonWidth, buttonHeight, 'КАК ИГРАТЬ', 0xffffff, false, () => {
        console.log('How to play clicked');
      });
      this.createGlassButton(width / 2, startY + spacing * 2, buttonWidth, buttonHeight, 'СУПЕР ПРЕДЛОЖЕНИЕ', 0xffd700, false, () => {
        this.showDonateOverlay();
      });
    }

    // Version Footer
    this.add.text(width / 2, height - Math.max(18, Math.round(height * 0.03)), 'v1.0.0 сборка', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.02), 11, 14)}px`,
      color: '#555566',
      align: 'center'
    }).setOrigin(0.5);
  }

  private showDonateOverlay() {
    const { width, height } = this.cameras.main;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    
    const panelW = Math.min(width - 40, 500);
    const panelH = 340;
    this.add.rectangle(width / 2, height / 2, panelW, panelH, 0x1f1f33).setStrokeStyle(2, 0xffd700);

    this.add.text(width / 2, height / 2 - 120, 'ПРЕМИУМ ПАК', {
      font: 'bold 28px Arial', color: '#ffd700'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 20, '+5,000,000 Валюты\nБЕСКОНЕЧНАЯ ЭНЕРГИЯ\nНАВЫКИ НА МАКСИМУМ\n\nСтоимость: 5000 руб.', {
      font: '20px Arial', color: '#ffffff', align: 'center', lineSpacing: 10
    }).setOrigin(0.5);

    const closeBtn = this.add.text(width / 2 + panelW / 2 - 30, height / 2 - panelH / 2 + 30, 'X', {
      font: 'bold 24px Arial', color: '#a39bc5'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    
    closeBtn.on('pointerdown', () => {
      this.scene.restart();
    });

    this.createGlassButton(width / 2, height / 2 + 100, 240, 50, 'ОПЛАТИТЬ', 0xffd700, true, () => {
      GameStateManager.getInstance().applyPremiumDonation();
      this.scene.restart(); // easy clean up and state reload
    });
  }

  private showNameInputOverlay() {
    const { width, height } = this.cameras.main;
    const gsm = GameStateManager.getInstance();
    
    // Overlay
    this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    
    const panelW = Math.min(width - 40, 400);
    const panelH = 220;
    this.add.rectangle(width / 2, height / 2, panelW, panelH, 0x1f1f33).setStrokeStyle(2, 0x4a4a6a);
    
    this.add.text(width / 2, height / 2 - 70, 'ВВЕДИ СВОЙ НИК:', {
      font: 'bold 20px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    let currentName = gsm.getPlayerName();
    if (currentName === 'Игрок') currentName = '';

    const nameDisplayW = panelW - 60;
    const nameBg = this.add.rectangle(width / 2, height / 2 - 20, nameDisplayW, 50, 0x0a0a1a).setStrokeStyle(1, 0x9d4edd).setInteractive({ useHandCursor: true });
    
    const nameText = this.add.text(width / 2, height / 2 - 20, currentName || 'ввести имя...', {
      font: '22px Arial', color: currentName ? '#ffffff' : '#555566'
    }).setOrigin(0.5);

    // Blinking cursor
    const cursor = this.add.text(nameText.x + nameText.width / 2 + 2, height / 2 - 20, '_', {
      font: '22px Arial', color: '#9d4edd'
    }).setOrigin(0, 0.5).setAlpha(1);

    this.tweens.add({
      targets: cursor,
      alpha: 0,
      duration: 500,
      yoyo: true,
      repeat: -1
    });

    const updateCursor = () => {
      cursor.x = nameText.x + nameText.width / 2 + 2;
      if (!currentName) {
        cursor.x = width / 2;
      }
    };
    updateCursor();

    const inputStyle = 'position: absolute; opacity: 0; pointer-events: none; z-index: -1;';
    const htmlInput = document.createElement('input');
    htmlInput.type = 'text';
    htmlInput.maxLength = 15;
    htmlInput.value = currentName;
    htmlInput.setAttribute('style', inputStyle);
    document.body.appendChild(htmlInput);

    const checkFocus = () => {
      if (document.activeElement === htmlInput) return;
      htmlInput.focus();
    };

    nameBg.on('pointerdown', () => checkFocus());

    const updateTextFromInput = () => {
      currentName = htmlInput.value;
      if (currentName) {
        nameText.setText(currentName).setColor('#ffffff');
      } else {
        nameText.setText('ввести имя...').setColor('#555566');
      }
      updateCursor();
    };

    htmlInput.addEventListener('input', updateTextFromInput);
    
    const keyEvent = (e: KeyboardEvent) => {
      if (document.activeElement !== htmlInput) {
         if (e.key === 'Backspace') {
           currentName = currentName.slice(0, -1);
           htmlInput.value = currentName;
           updateTextFromInput();
         } else if (e.key.length === 1) {
           if (currentName.length < 15) {
             currentName += e.key;
             htmlInput.value = currentName;
             updateTextFromInput();
           }
         }
      }
    };
    this.input.keyboard?.on('keydown', keyEvent);

    this.createGlassButton(width / 2, height / 2 + 60, 240, 45, 'ПОДТВЕРДИТЬ', 0x9d4edd, true, () => {
      const finalName = currentName.trim() || 'Игрок';
      gsm.setPlayerName(finalName);
      
      this.input.keyboard?.off('keydown', keyEvent);
      htmlInput.remove();
      
      CutsceneManager.playFromMenu(this, CutsceneManager.intro('HubScene', finalName));
    });
    
    setTimeout(() => htmlInput.focus(), 100);
  }

  private handleResize() {
    this.scene.restart();
  }

  private createAtmosphericBackground(width: number, height: number) {
    // Base dark gradient (Deep blue to dark violet)
    const bgGraphics = this.add.graphics();
    bgGraphics.fillGradientStyle(0x0a0510, 0x0a0510, 0x1f0f33, 0x180b29, 1);
    bgGraphics.fillRect(0, 0, width, height);

    // Subtle neon glows in the corners (simulating LED strips in a bedroom)
    const glow1 = this.add.graphics();
    glow1.fillStyle(0x7b2cbf, 0.15);
    glow1.fillCircle(0, height, 250);

    const glow2 = this.add.graphics();
    glow2.fillStyle(0x3a0ca3, 0.15);
    glow2.fillCircle(width, 0, 200);

    // Floating particles (dust in the room)
    for (let i = 0; i < 20; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      const alpha = Phaser.Math.FloatBetween(0.1, 0.4);
      const size = Phaser.Math.FloatBetween(1, 3);
      
      const particle = this.add.circle(x, y, size, 0xffffff, alpha);
      
      this.tweens.add({
        targets: particle,
        y: y - Phaser.Math.Between(20, 50),
        alpha: 0,
        duration: Phaser.Math.Between(3000, 6000),
        repeat: -1,
        yoyo: false,
        delay: Phaser.Math.Between(0, 3000)
      });
    }
  }

  private createLogo(width: number, height: number) {
    // Title shadow/glow
    this.add.text(width / 2, height * 0.2, 'Musicloud', {
      fontFamily: '"Impact", "Arial Black", sans-serif',
      fontSize: '48px',
      color: '#c77dff',
      stroke: '#e0aaff',
      strokeThickness: 2,
      shadow: { blur: 15, color: '#9d4edd', fill: true }
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(width / 2, height * 0.28, 'от школы до стадионов', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: '16px',
      color: '#a39bc5',
      fontStyle: 'italic',
      letterSpacing: 1.5
    }).setOrigin(0.5);
  }

  private createGlassButton(
    x: number,
    y: number,
    btnWidth: number,
    btnHeight: number,
    text: string,
    accentColor: number,
    isPrimary: boolean,
    onClick: () => void,
  ) {
    
    // Container for the button elements
    const container = this.add.container(x, y);

    // Base glass rect
    const bg = this.add.graphics();
    bg.fillStyle(0x1a1525, isPrimary ? 0.8 : 0.6); // Darker glass
    bg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 12);
    
    // Border
    const border = this.add.graphics();
    border.lineStyle(2, accentColor, isPrimary ? 0.8 : 0.3);
    border.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 12);

    // Text label
    const label = this.add.text(0, 0, text, {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(btnHeight * 0.34), 14, 21)}px`,
      fontStyle: isPrimary ? 'bold' : 'normal',
      color: isPrimary ? '#ffffff' : '#ccbbed',
      letterSpacing: 1
    } as Phaser.Types.GameObjects.Text.TextStyle).setOrigin(0.5);

    container.add([bg, border, label]);

    // Setup interactivity on a hidden physics shape or interactive zone
    const zone = this.add.zone(0, 0, Math.max(btnWidth, 180), Math.max(btnHeight, 56))
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    
    container.add(zone);

    // Hover & Click animations
    zone.on('pointerover', () => {
      this.tweens.add({
        targets: container,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 200,
        ease: 'Sine.easeOut'
      });
      if (!isPrimary) {
        border.clear();
        border.lineStyle(2, accentColor, 0.6);
        border.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 12);
      }
    });

    zone.on('pointerout', () => {
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 200,
        ease: 'Sine.easeOut'
      });
      if (!isPrimary) {
        border.clear();
        border.lineStyle(2, accentColor, 0.3);
        border.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 12);
      }
    });

    zone.on('pointerdown', () => {
      this.tweens.add({
        targets: container,
        scaleX: 0.95,
        scaleY: 0.95,
        duration: 100,
        ease: 'Sine.easeIn',
        yoyo: true,
        onComplete: onClick
      });
    });
  }
}
