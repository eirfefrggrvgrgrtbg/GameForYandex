import BasePanel from './BasePanel';
import { UIFactory } from '../ui/UIFactory';
import { GameStateManager } from '../core/GameStateManager';

export default class StudioPanel extends BasePanel {
  constructor() {
    super('StudioPanel', 'МУКИ ТВОРЧЕСТВА');
    this.isActionsAutoRendered = false;
    this.actionStartY = 280;
  }

  create() {
    super.create();
    this.applyMusicBackground();
    
    const width = this.cameras.main.width;
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const debt = gsm.getCreativeDebtSnapshot();
    const creativeBlocked = debt.blocked;
    const cw = Math.min(width - 30, 600);
    const cx = (width - cw) / 2;

    this.add.text(width / 2, 82, 'Цепочка продакшна: Текст → Бит → Вокал → Сведение и мастеринг → Релиз', {
      fontFamily: 'Arial', fontSize: '12px', color: '#b8c1ff', align: 'center'
    }).setOrigin(0.5);

    this.add.text(width / 2, 102, `Твои уровни: Текст ${state.skills.text.level} | Биты ${state.skills.beatmaking.level} | Флоу ${state.skills.flow.level} | Сведение ${state.skills.mixing.level} | Промо ${state.skills.promotion.level}`, {
      fontFamily: 'monospace', fontSize: '11px', color: '#8ecae6', align: 'center'
    }).setOrigin(0.5);

    const cta = this.add.text(width / 2, 170, 'ЗАПИСАТЬ МУЗЫКУ', {
      font: 'bold 26px Arial',
      color: creativeBlocked ? '#7f859e' : '#0b0b0b',
      backgroundColor: creativeBlocked ? '#3c3f4f' : '#ffd166',
      padding: { x: 28, y: 14 },
      align: 'center',
    }).setOrigin(0.5);

    if (!creativeBlocked) {
      cta.setInteractive({ useHandCursor: true });
      cta.on('pointerdown', () => {
        this.scene.stop();
        this.scene.launch('TrackBuilderPanel');
      });
    } else {
      cta.setInteractive({ useHandCursor: true });
      cta.on('pointerdown', () => {
        UIFactory.createFeedbackToast(
          this,
          width / 2,
          this.cameras.main.height - 95,
          'ТВОРЧЕСТВО ЗАБЛОКИРОВАНО',
          `Сначала погаси долг за жильё: $${debt.debt}.`,
          true,
        );
      });
    }

    this.add.text(width / 2, 214, creativeBlocked ? `Долг: $${debt.debt} • запись временно недоступна` : 'Главное действие: запуск студийной сессии и запись трека', {
      fontFamily: 'Arial', fontSize: '12px', color: creativeBlocked ? '#ff8fab' : '#b8c1ff', align: 'center'
    }).setOrigin(0.5);

    const trainCard = UIFactory.createActionCard(
      this, cx, 260, cw, 80,
      '🧠', 'Подкачать навыки', 'Быстрый переход в экран навыков перед записью нового материала.', 'Тренировка мини-играми', false,
      () => {
        this.scene.stop();
        this.scene.launch('SkillsPanel');
      }
    );
    this.add.existing(trainCard);

    const historyCard = UIFactory.createActionCard(
      this, cx, 350, cw, 80,
      '📈', 'История релизов', 'Все выпущенные треки: лучший, просмотры, качество и статус.', 'Лучший трек, хит/провал, динамика', false,
      () => {
        this.scene.stop();
        this.scene.launch('TrackHistoryPanel');
      }
    );
    this.add.existing(historyCard);

    const canUseGearAd = gsm.canUseGearAd();
    const isRandomDropVisible = canUseGearAd && Math.random() < 0.5;
    if (isRandomDropVisible) {
      const usesLeft = Math.max(0, 2 - state.gearAdsUsedInStage);
      const adGearCard = UIFactory.createActionCard(
        this, cx, 440, cw, 76,
        '📦', 'Рекламный дроп с оборудованием', 'Получи бесплатный базовый бит или девайс.', `Лимит в фазе: ${usesLeft}/2 | [СМОТРЕТЬ РЕКЛАМУ]`, false,
        () => {
          if (!gsm.consumeGearAdUse()) {
            UIFactory.createFeedbackToast(
              this,
              width / 2,
              this.cameras.main.height - 95,
              'РЕКЛАМНЫЙ ДРОП',
              'Лимит в этой фазе уже исчерпан.',
              true,
            );
            return;
          }

          const rewardBeat = Math.random() < 0.5;
          if (rewardBeat) {
            gsm.addSkillExp('beatmaking', 35);
          } else {
            gsm.addSkillExp('mixing', 35);
          }

          const newState = gsm.getState();
          const leftAfter = Math.max(0, 2 - newState.gearAdsUsedInStage);
          UIFactory.createFeedbackToast(
            this,
            width / 2,
            this.cameras.main.height - 95,
            'НАГРАДА ЗА РЕКЛАМУ',
            rewardBeat
              ? `Получен базовый набор битов (+35 XP к битам). Осталось ${leftAfter}/2 в фазе.`
              : `Получено базовое оборудование для сведения (+35 XP к сведению). Осталось ${leftAfter}/2 в фазе.`,
            false,
          );

          this.time.delayedCall(700, () => this.scene.restart());
        }
      );
      this.add.existing(adGearCard);
    }
  }

  private applyMusicBackground() {
    if (!this.textures.exists('bg_studio_phase1')) {
      return;
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const bgImage = this.add.image(width / 2, height / 2, 'bg_studio_phase1').setDisplaySize(width, height);
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.45).setOrigin(0);

    this.children.sendToBack(overlay);
    this.children.sendToBack(bgImage);
  }
}
