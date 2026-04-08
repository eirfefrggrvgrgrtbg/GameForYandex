const fs = require('fs');

const path = 'src/panels/StudioPanel.ts';
let content = fs.readFileSync(path, 'utf8');

// Inside StudioPanel create()
// Change cta interaction
content = content.replace(`    if (!creativeBlocked) {
      cta.setInteractive({ useHandCursor: true });
      cta.on('pointerdown', () => {
        this.scene.stop();
        this.scene.launch('TrackBuilderPanel');
      });
    }`, `    if (!creativeBlocked) {
      cta.setInteractive({ useHandCursor: true });
      cta.on('pointerdown', () => {
        if (gsm.getState().energy < 30) {
            UIFactory.createFeedbackToast(
                this,
                width / 2,
                this.cameras.main.height - 95,
                'НЕДОСТАТОЧНО ЭНЕРГИИ',
                'Для запуска студийной сессии нужно минимум 30⚡.',
                true,
            );
            return;
        }
        this.scene.stop();
        this.scene.launch('TrackBuilderPanel');
      });
    }`);

fs.writeFileSync(path, content, 'utf8');
