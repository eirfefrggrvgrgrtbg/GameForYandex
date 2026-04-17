import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { I18n } from '../i18n/I18n';

export default class EventHistoryPanel extends Phaser.Scene {
  constructor() {
    super('EventHistoryPanel');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dark background
    this.add.rectangle(0, 0, width, height, 0x000000, 0.95).setOrigin(0);

    // Title
    this.add.text(width / 2, 30, I18n.t('ИСТОРИЯ СОБЫТИЙ'), {
      font: 'bold 24px Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    const state = GameStateManager.getInstance().getState();
    const history = state.eventHistory || [];

    if (history.length === 0) {
      this.add.text(width / 2, height / 2, I18n.t('Пока нет событий в истории'), {
        font: '18px Arial',
        color: '#888888'
      }).setOrigin(0.5);
    } else {
      const topSafe = 80;
      const bottomSafe = Math.max(90, Math.round(height * 0.12));
      const maxAreaH = height - topSafe - bottomSafe;

      const scrollCont = this.add.container(0, topSafe);
      let contentTotalHeight = 0;
      const padX = 20;
      const textW = width - padX * 2;

      history.forEach((entry, index) => {
        const bg = this.add.graphics();
        scrollCont.add(bg);

        const txt = this.add.text(padX, contentTotalHeight + 10, I18n.translateText(entry), {
          font: '14px Arial',
          color: '#cccccc',
          wordWrap: { width: textW }
        });
        scrollCont.add(txt);

        const rowH = txt.height + 20;
        bg.fillStyle(index % 2 === 0 ? 0x111111 : 0x1a1a1a, 0.9);
        bg.fillRect(padX - 10, contentTotalHeight, textW + 20, rowH);
        bg.lineStyle(1, 0x333333, 0.5);
        bg.strokeRect(padX - 10, contentTotalHeight, textW + 20, rowH);

        contentTotalHeight += rowH;
      });

      if (contentTotalHeight > maxAreaH) {
        const maskG = this.make.graphics();
        maskG.setVisible(false);
        maskG.fillStyle(0xffffff);
        maskG.fillRect(0, topSafe, width, maxAreaH);
        scrollCont.setMask(maskG.createGeometryMask());

        let scrollY = 0;
        const maxScroll = contentTotalHeight - maxAreaH;

        const setScroll = (val: number) => {
          scrollY = Phaser.Math.Clamp(val, 0, maxScroll);
          scrollCont.y = topSafe - scrollY;
        };

        const listZone = this.add.zone(width / 2, topSafe + maxAreaH / 2, width, maxAreaH)
          .setRectangleDropZone(width, maxAreaH)
          .setInteractive({ useHandCursor: true, draggable: true });

        let dragStartY = 0;
        let dragStartScroll = 0;

        listZone.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
          dragStartY = ptr.y;
          dragStartScroll = scrollY;
        });

        listZone.on('pointermove', (ptr: Phaser.Input.Pointer) => {
          if (!ptr.isDown) return;
          setScroll(dragStartScroll - (ptr.y - dragStartY));
        });

        this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
          setScroll(scrollY + dy * 0.7);
        });
      }
    }

    const closeBtn = this.add.text(width / 2, height - 40, I18n.t('Закрыть'), {
      font: '16px Arial',
      color: '#ffffff',
      backgroundColor: '#333333',
      padding: { x: 30, y: 12 }
    }).setOrigin(0.5).setInteractive();

    closeBtn.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }
}
