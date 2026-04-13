const fs = require('fs');
let code = fs.readFileSync('src/scenes/MainMenuScene.ts', 'utf8');

const overlayMethod = 
  private showNameInputOverlay() {
    const { width, height } = this.cameras.main;
    const gsm = GameStateManager.getInstance();
    
    // Overlay
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    
    const panelW = Math.min(width - 40, 400);
    const panelH = 220;
    const panel = this.add.rectangle(width / 2, height / 2, panelW, panelH, 0x1f1f33).setStrokeStyle(2, 0x4a4a6a);
    
    const title = this.add.text(width / 2, height / 2 - 70, 'ВВЕДИ СВОЙ НИК:', {
      font: 'bold 20px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    let currentName = gsm.getPlayerName();
    if (currentName === 'Игрок') currentName = '';

    const nameDisplayW = panelW - 60;
    const nameBg = this.add.rectangle(width / 2, height / 2 - 20, nameDisplayW, 50, 0x0a0a1a).setStrokeStyle(1, 0x9d4edd).setInteractive({ useHandCursor: true });
    
    const nameText = this.add.text(width / 2, height / 2 - 20, currentName || 'Нажми чтобы ввести...', {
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

    // Hidden HTML Input for Mobile Keyboard Support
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
        nameText.setText('Нажми чтобы ввести...').setColor('#555566');
      }
      updateCursor();
    };

    htmlInput.addEventListener('input', updateTextFromInput);
    htmlInput.addEventListener('blur', () => {
      // Optional: keep focus or let it blur
    });
    
    // Fallback PC Keyboard listener just in case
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
    this.input.keyboard.on('keydown', keyEvent);

    const submitBtn = this.createGlassButton(width / 2, height / 2 + 50, 200, 45, 'ПОДТВЕРДИТЬ', 0x9d4edd, true, () => {
      const finalName = currentName.trim() || 'Игрок';
      gsm.setPlayerName(finalName);
      
      // Cleanup
      this.input.keyboard.off('keydown', keyEvent);
      htmlInput.remove();
      
      CutsceneManager.playFromMenu(this, CutsceneManager.intro('HubScene', finalName));
    });
    
    // Automatically focus the input when opening the dialog
    setTimeout(() => {
        htmlInput.focus();
    }, 100);
  }
;

code = code.replace('private requestPlayerNameAndStart() {', overlayMethod + '\n  private _oldRequestPlayerNameAndStart() {');
code = code.replace(/this\.requestPlayerNameAndStart\(\);/g, 'this.showNameInputOverlay();');

fs.writeFileSync('src/scenes/MainMenuScene.ts', code);
console.log('Injected custom name prompt successfully!');
