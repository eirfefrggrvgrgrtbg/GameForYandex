import Phaser from 'phaser';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';

type HelpSection = {
  icon: string;
  title: string;
  body: string;
};

const INTRO = 'Добро пожаловать в Musicloud! Твоя цель - пройти путь от первых домашних записей до больших концертов и туров.';

const HELP_SECTIONS: HelpSection[] = [
  {
    icon: '🎤',
    title: I18n.t('Создание треков'),
    body: 'Выбирай тему, создавай текст, биты и своди трек. Шанс успеха зависит от навыков, качества записи и текущего настроения. Выпускай треки, чтобы получать фанатов, просмотры и игровые деньги.',
  },
  {
    icon: '⚡',
    title: I18n.t('Энергия и выгорание'),
    body: 'Каждое действие тратит энергию. Если энергия упадет до нуля, день закончится. Долгая работа без отдыха повышает стресс, а высокий стресс снижает эффективность действий.',
  },
  {
    icon: '🎓',
    title: I18n.t('Первый этап: школа'),
    body: 'В начале нужно совмещать музыку и учебу. Готовься к экзаменам, подрабатывай и постепенно улучшай навыки. Серьезное отношение к школе помогает спокойнее перейти к следующему этапу.',
  },
  {
    icon: '⭐',
    title: I18n.t('Популярность'),
    body: 'Чем выше популярность и больше фанатов, тем больше дохода дают релизы. Набирай аудиторию, открывай концерты, клипы, совместные треки и туры.',
  },
  {
    icon: '🛒',
    title: I18n.t('Магазины'),
    body: 'Обычный магазин использует игровые доллары для оборудования. Премиум-раздел использует реальные покупки Яндекс Игр и не списывает игровые деньги.',
  },
  {
    icon: '💡',
    title: I18n.t('Совет'),
    body: 'Сначала подтягивай навыки дома, выпускай демо-треки, следи за энергией и настроением. Если интерфейс не помещается, прокручивай список колесом мыши или свайпом.',
  },
];

export default class HowToPlayPanel extends Phaser.Scene {
  private resizeBound = false;

  constructor() {
    super('HowToPlayPanel');
  }

  create() {
    const { width, height } = this.cameras.main;

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      });
    }

    const isMobile = RS.isMobile(width);
    const safeX = RS.sidePad(width);
    const panelW = Math.min(width - safeX * 2, isMobile ? 560 : 920);
    const panelX = (width - panelW) / 2;
    const headerY = RS.panelHeaderY(height);
    const listTop = Math.max(headerY + 48, Math.round(height * (isMobile ? 0.12 : 0.13)));
    const closeY = RS.closeBtnY(height);
    const viewportH = Math.max(140, closeY - listTop - Math.max(54, Math.round(height * 0.035)));
    const pad = isMobile ? 14 : 22;
    const titleFs = isMobile ? 15 : 18;
    const bodyFs = isMobile ? 13 : 16;
    const introFs = isMobile ? 13 : 17;
    const sectionGap = isMobile ? 10 : 14;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x070911, 0x120a1f, 0x1f1233, 0x09070f, 1);
    bg.fillRect(0, 0, width, height);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.46).setOrigin(0).setInteractive();
    this.add.rectangle(width / 2, 0, width, 4, 0x9d4edd, 0.95).setOrigin(0.5, 0);

    UIFactory.createHeader(this, I18n.t('КАК ИГРАТЬ'), width);

    const frame = this.add.graphics();
    frame.fillStyle(0x151025, 0.94);
    frame.fillRoundedRect(panelX, listTop, panelW, viewportH, 8);
    frame.lineStyle(2, 0x3a2555, 0.9);
    frame.strokeRoundedRect(panelX, listTop, panelW, viewportH, 8);

    const content = this.add.container(0, listTop);
    let cursorY = pad;

    const intro = this.add.text(panelX + pad, cursorY, INTRO, {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${introFs}px`,
      color: '#e6e0f5',
      lineSpacing: 5,
      wordWrap: { width: panelW - pad * 2, useAdvancedWrap: true },
    });
    content.add(intro);
    cursorY += intro.height + sectionGap + 4;

    HELP_SECTIONS.forEach((section) => {
      const sectionTop = cursorY;
      const iconX = panelX + pad;
      const textX = iconX + (isMobile ? 34 : 42);
      const textW = panelX + panelW - pad - textX;

      const icon = this.add.text(iconX, sectionTop + 2, section.icon, {
        fontFamily: 'Arial',
        fontSize: `${isMobile ? 22 : 28}px`,
      });
      content.add(icon);

      const title = this.add.text(textX, sectionTop, section.title.toUpperCase(), {
        fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
        fontSize: `${titleFs}px`,
        color: '#e0aaff',
        fontStyle: 'bold',
        wordWrap: { width: textW, useAdvancedWrap: true },
      });
      content.add(title);

      const body = this.add.text(textX, title.y + title.height + 5, section.body, {
        fontFamily: 'Arial',
        fontSize: `${bodyFs}px`,
        color: '#cfc9dd',
        lineSpacing: isMobile ? 4 : 6,
        wordWrap: { width: textW, useAdvancedWrap: true },
      });
      content.add(body);

      cursorY = Math.max(icon.y + icon.height, body.y + body.height) + sectionGap;
    });

    const contentH = cursorY + pad;
    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(panelX, listTop, panelW, viewportH);
    content.setMask(maskRect.createGeometryMask());

    const scrollbarTrack = this.add.rectangle(panelX + panelW - 8, listTop + 8, 3, viewportH - 16, 0x312345, 0.8)
      .setOrigin(0.5, 0);
    const scrollbarThumbH = Math.max(28, (viewportH - 16) * Math.min(1, viewportH / Math.max(viewportH, contentH)));
    const scrollbarThumb = this.add.rectangle(panelX + panelW - 8, listTop + 8, 5, scrollbarThumbH, 0x9d4edd, 0.95)
      .setOrigin(0.5, 0);
    const maxScroll = Math.max(0, contentH - viewportH);
    scrollbarTrack.setVisible(maxScroll > 0);
    scrollbarThumb.setVisible(maxScroll > 0);

    const setScroll = (offset: number) => {
      const scroll = Phaser.Math.Clamp(offset, 0, maxScroll);
      content.y = listTop - scroll;
      if (maxScroll > 0) {
        const trackH = viewportH - 16 - scrollbarThumbH;
        scrollbarThumb.y = listTop + 8 + trackH * (scroll / maxScroll);
      }
    };

    let dragStartY = 0;
    let scrollStart = 0;
    const dragZone = this.add.zone(panelX, listTop, panelW, viewportH)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });

    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      scrollStart = listTop - content.y;
    });

    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      setScroll(scrollStart - (pointer.y - dragStartY));
    });

    this.input.on('wheel', (_pointer: unknown, _go: unknown, _dx: number, dy: number) => {
      setScroll(listTop - content.y + dy * 0.45);
    });

    UIFactory.createCloseButton(this, width, height, I18n.t('НАЗАД'), () => {
      this.scene.stop();
      this.scene.resume('MainMenuScene');
    });
  }

  private handleResize() {
    this.scene.restart();
  }
}
