import Phaser from 'phaser';
import { SaveLoadService } from '../core/SaveLoadService';
import { GameStateManager } from '../core/GameStateManager';
import { CutsceneManager } from '../narrative/CutsceneManager';
import { YandexAds } from '../core/YandexAds';
import { I18n } from '../i18n/I18n';

export default class MainMenuScene extends Phaser.Scene {
  private resizeBound = false;
  private isOverlayActive = false;
  private domOverlayElement?: HTMLElement;

  constructor() {
    super('MainMenuScene');
  }

  init() {
    this.resizeBound = false;
    this.isOverlayActive = false;
    this.domOverlayElement = undefined;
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

    // Settings
    const settingsBtn = this.add.text(width - Math.max(16, Math.round(width * 0.03)), Math.max(16, Math.round(height * 0.03)), '⚙️', {
      fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", Arial, sans-serif',
      fontSize: `${Math.max(22, Math.round(Math.min(width, height) * 0.05))}px`
    }).setOrigin(1, 0).setDepth(100).setInteractive({ useHandCursor: true });
    
    settingsBtn.on('pointerover', () => {
      this.tweens.add({ targets: settingsBtn, scale: 1.15, duration: 150 });
    });
    settingsBtn.on('pointerout', () => {
      this.tweens.add({ targets: settingsBtn, scale: 1, duration: 150 });
    });
    settingsBtn.on('pointerdown', () => {
      this.scene.launch('SettingsPanel');
    });

    // 3. Check for existing save
    const hasSave = !!SaveLoadService.load('player_save');

    // 4. Buttons
    const startY = height * 0.52;
    const spacing = buttonHeight + Math.round(height * 0.024);

    let currentY = startY;

    this.createGlassButton(width / 2, currentY, buttonWidth, buttonHeight, I18n.t('НОВАЯ ИГРА'), 0x9d4edd, !hasSave, () => {
      if (hasSave) {
        if (!window.confirm(I18n.t('Начать новую игру? Ваш текущий прогресс будет навсегда утерян.'))) {
          return;
        }
      }
      localStorage.removeItem('musicloud_player_save');
      GameStateManager.getInstance().resetForNewGame();
      this.showNameInputOverlay();
    });
    currentY += spacing;

    if (hasSave) {
      this.createGlassButton(width / 2, currentY, buttonWidth, buttonHeight, I18n.t('ПРОДОЛЖИТЬ'), 0x9d4edd, true, () => {
        this.scene.start('HubScene');
      });
      currentY += spacing;
    }

    this.createGlassButton(width / 2, currentY, buttonWidth, buttonHeight, I18n.t('КАК ИГРАТЬ'), 0xffffff, false, () => {
      this.scene.pause();
      this.scene.launch('HowToPlayPanel');
    });

    // Version Footer
    this.add.text(width / 2, height - Math.max(18, Math.round(height * 0.03)), 'v1.0.0 сборка', {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Phaser.Math.Clamp(Math.round(width * 0.02), 11, 14)}px`,
      color: '#555566',
      align: 'center'
    }).setOrigin(0.5);

    YandexAds.notifyGameReady();
  }

  private showNameInputOverlay() {
    this.isOverlayActive = true;
    const { width, height } = this.cameras.main;
    const gsm = GameStateManager.getInstance();
    
    // Overlay
    const darkBg = this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    
    const panelW = Math.min(width - 40, 400);
    const panelH = Math.min(height - 40, 260); // Достаточно места для инпута и кнопки
    const panelBox = this.add.rectangle(width / 2, height / 2, panelW, panelH, 0x1f1f33).setStrokeStyle(2, 0x4a4a6a);
    
    // Центрируем заголовок относительно верхнего края панели
    const promptText = this.add.text(width / 2, height / 2 - (panelH / 2) + 30, I18n.t('ВВЕДИ СВОЙ НИК:'), {
      font: 'bold 20px Arial', color: '#ffffff', align: 'center', wordWrap: { width: panelW - 40 }
    }).setOrigin(0.5);

    let currentName = gsm.getPlayerName();
    if (currentName === I18n.t('Игрок')) currentName = '';

    // Create full DOM Overlay for input and confirm button
    // This correctly bypasses iOS/Android mobile keyboard bugs where invisible inputs ignore focuses
    const domOverlay = document.createElement('div');
    domOverlay.style.position = 'absolute';
    domOverlay.style.top = `${height / 2 - panelH / 2}px`;
    domOverlay.style.left = `${width / 2 - panelW / 2}px`;
    domOverlay.style.width = `${panelW}px`;
    domOverlay.style.height = `${panelH}px`;
    domOverlay.style.display = 'flex';
    domOverlay.style.flexDirection = 'column';
    domOverlay.style.justifyContent = 'center';
    domOverlay.style.alignItems = 'center';
    domOverlay.style.zIndex = '1000'; // Make sure it's above Phaser canvas
    domOverlay.style.pointerEvents = 'auto'; 
    domOverlay.style.paddingTop = '30px'; // Отступ от заголовка

    const inputStyle = `
      width: ${panelW - 60}px;
      height: 45px;
      margin-bottom: 20px;
      background: #0a0a1a;
      border: 1px solid #9d4edd;
      color: #ffffff;
      font-size: 20px;
      text-align: center;
      outline: none;
      font-family: Arial;
    `;
    const htmlInput = document.createElement('input');
    htmlInput.type = 'text';
    htmlInput.maxLength = 15;
    htmlInput.value = currentName;
    htmlInput.placeholder = I18n.t('ввести имя...');
    htmlInput.setAttribute('style', inputStyle);
    domOverlay.appendChild(htmlInput);

    const btnStyle = `
      width: ${Math.min(panelW - 40, 240)}px;
      height: ${Math.max(44, Math.round(panelH * 0.2))}px;
      background: rgba(26, 21, 37, 0.8);
      border: 2px solid rgba(157, 78, 221, 0.8);
      border-radius: 12px;
      color: #ffffff;
      font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
    `;
    const submitBtn = document.createElement('button');
    submitBtn.innerText = I18n.t('ПОДТВЕРДИТЬ');
    submitBtn.setAttribute('style', btnStyle);
    
    // Quick hover effect
    submitBtn.onpointerover = () => submitBtn.style.background = 'rgba(40, 21, 57, 0.9)';
    submitBtn.onpointerout = () => submitBtn.style.background = 'rgba(26, 21, 37, 0.8)';
    
    domOverlay.appendChild(submitBtn);

    const container = document.getElementById('game-container') || document.body;
    container.appendChild(domOverlay);
    this.domOverlayElement = domOverlay;

    setTimeout(() => htmlInput.focus(), 100);

    const cleanup = () => {
      if (this.domOverlayElement && this.domOverlayElement.parentNode) {
        this.domOverlayElement.remove();
      }
      this.domOverlayElement = undefined;
      if (promptText && promptText.scene) promptText.destroy();
      if (panelBox && panelBox.scene) panelBox.destroy();
      if (darkBg && darkBg.scene) darkBg.destroy();
      this.isOverlayActive = false;
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);

    submitBtn.onclick = () => {
      const finalName = htmlInput.value.trim() || I18n.t('Игрок');
      gsm.setPlayerName(finalName);
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      cleanup();
      CutsceneManager.playFromMenu(this, CutsceneManager.intro('HubScene', finalName));
    };
  }

  private handleResize() {
    if (!this.isOverlayActive) {
      this.scene.restart();
    } else {
      // Mute restart, but adjust the DOM overlay position
      if (this.domOverlayElement) {
        const { width, height } = this.cameras.main;
        const panelW = Math.min(width - 40, 400);
        const panelH = Math.min(height - 40, 260);
        this.domOverlayElement.style.top = `${height / 2 - panelH / 2}px`;
        this.domOverlayElement.style.left = `${width / 2 - panelW / 2}px`;
        this.domOverlayElement.style.width = `${panelW}px`;
        this.domOverlayElement.style.height = `${panelH}px`;
        // Background and other scene elements will stay top-left aligned due to lack of restart,
        // but normally mobile keyboards just compress height. For full desktop resize, it's better to
        // just let it be or redraw elements. We'll leave it as is to keep focus on input.
      }
    }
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
    this.add.text(width / 2, height * 0.28, I18n.t('от школы до стадионов'), {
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
