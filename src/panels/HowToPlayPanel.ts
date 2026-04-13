import Phaser from 'phaser';
import { UIFactory } from '../ui/UIFactory';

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

    // BG
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x070911, 0x120a1f, 0x1f1233, 0x09070f, 1);
    bg.fillRect(0, 0, width, height);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.5).setOrigin(0);

    UIFactory.createHeader(this, 'КАК ИГРАТЬ', width);

    // Scrollable area
    const startY = height * 0.16;
    const contentW = Math.min(width * 0.9, 500);
    const boxBg = this.add.rectangle(width / 2, startY, contentW, height * 0.7, 0x151025).setOrigin(0.5, 0).setStrokeStyle(2, 0x3a2555);

    const txt = `Добро пожаловать в Musicloud!

Твоя цель — пройти путь от записи треков в подвале школы до стадионных туров.

🎤 СОЗДАНИЕ ТРЕКОВ
Выбирай тему, создавай текст, биты и своди трек. Шанс успеха зависит от твоих Навыков (Флоу, Текст, Биты) и качества настроения. Обязательно выпускай треки, чтобы получать фанатов и деньги!

🔋 ЭНЕРГИЯ И ВЫГОРАНИЕ
Каждое действие тратит Энергию. Если энергия упадет до нуля, день закончится. Если долго работать без отдыха, растет Стресс. Из-за стресса наступает Выгорание — твои действия становятся менее эффективными!

🎓 I ЭТАП: ШКОЛА
В начале тебе придется совмещать музыку и учебу. Не заваливай экзамены! Зарабатывай деньги на подработках. Относись к школе серьезно, пока не станешь популярнее.

⭐ ПОПУЛЯРНОСТЬ
Чем выше популярность и больше фанатов, тем больше денег приносят треки. Набирай Фанатов, открывай живые выступления, фиты с артистами и отправляйся в туры!

Совет: Сначала подтягивай навыки дома, пиши треки-демки и держи настроение на высоком уровне.`;

    const textStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Math.max(14, Math.round(width * 0.04))}px`,
      color: '#dddddd',
      wordWrap: { width: contentW - 40 },
      lineSpacing: 8
    };

    const textObj = this.add.text(width / 2, startY + 20, txt, textStyle).setOrigin(0.5, 0);

    // Scroll mask setup
    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(width / 2 - contentW / 2, startY, contentW, height * 0.7);
    textObj.setMask(maskRect.createGeometryMask());

    // Basic drag interaction
    const dragZone = this.add.zone(width / 2, startY + (height * 0.7) / 2, contentW, height * 0.7).setInteractive();
    let dragStartY = 0;
    let cardStartY = 0;

    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      cardStartY = textObj.y;
    });

    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      let dy = pointer.y - dragStartY;
      let newY = cardStartY + dy;
      
      const maxY = startY + 20;
      const minY = Math.min(maxY, startY + 20 - (textObj.height - height * 0.7 + 40));
      
      if (newY > maxY) newY = maxY;
      if (newY < minY) newY = minY; 
      
      textObj.y = newY;
    });


    // Close Button
    UIFactory.createCloseButton(this, width, height, 'НАЗАД', () => {
      this.scene.stop();
      this.scene.resume('MainMenuScene');
    });
  }

  private handleResize() {
    this.scene.restart();
  }
}
