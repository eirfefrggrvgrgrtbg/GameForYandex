import BasePanel from './BasePanel';
import { CareerManager } from '../logic/CareerManager';
import { GameStateManager } from '../core/GameStateManager';
import { UIFactory } from '../ui/UIFactory';
import type { ConcertModeConfig } from '../logic/CareerManager';
import type { ConcertTier } from '../data/ConcertScenarios';

type ConcertCardDef = {
  tier: ConcertTier;
  icon: string;
  title: string;
  desc: string;
};

const CONCERT_CARD_DEFS: ConcertCardDef[] = [
  {
    tier: 'niche',
    icon: '🎸',
    title: 'Нишевая сцена',
    desc: 'Камерный зал, быстрые решения и мягкий риск.',
  },
  {
    tier: 'medium',
    icon: '🪩',
    title: 'Клубный сет',
    desc: 'Средняя площадка: ставки выше, ошибок не прощают.',
  },
  {
    tier: 'high',
    icon: '🔥',
    title: 'Большой лайв',
    desc: 'Арена и максимум давления. Большие цифры, большие потери.',
  },
];

export default class ConcertPanel extends BasePanel {
  constructor() {
    super('ConcertPanel', 'КОНЦЕРТЫ');
    this.isActionsAutoRendered = false;
  }

  create() {
    super.create();

    this.buildUI();
  }

  private buildUI() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();

    this.add.text(width / 2, Math.max(76, Math.round(height * 0.1)), 'Отдельный режим концерта: решения на сцене и живые последствия.', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ff80ab', fontStyle: 'italic', align: 'center',
      wordWrap: { width: Math.min(680, width - 30) },
    }).setOrigin(0.5);

    let currentY = Math.max(110, Math.round(height * 0.145));

    const createOpt = (def: ConcertCardDef, cfg: ConcertModeConfig, isLocked: boolean, blocker?: string) => {
      const cw = Math.min(width - 30, 600);
      const cx = (width - cw) / 2;
      const costLabel = cfg.entryCost > 0 ? `💰 Вход: $${cfg.entryCost}` : '💰 Вход: бесплатно';
      const stats = `❓ ${cfg.questionCount} | ⚡ ${cfg.energyCost} | ${costLabel} | 💵 ${cfg.potential.money.min}..${cfg.potential.money.max} | 👥 ${cfg.potential.fans.min}..${cfg.potential.fans.max} | 🎧 ${cfg.potential.listens.min}..${cfg.potential.listens.max}`;
      const description = `${def.desc} Риск: ${cfg.riskLabel}.`;

      const card = UIFactory.createActionCard(
        this, cx, currentY, cw, 90,
        def.icon, `${def.title} • ${cfg.venue}`, description, stats,
        isLocked,
        () => this.launchConcertMode(def.tier)
      );

      this.add.existing(card);
      if (blocker) {
        this.add.text(width / 2, currentY + 96, blocker, {
          fontFamily: 'Arial',
          fontSize: '11px',
          color: '#ff6666',
          align: 'center',
          wordWrap: { width: Math.min(680, width - 30) },
        }).setOrigin(0.5);
        currentY += 122;
        return;
      }

      currentY += 104;
    };

    CONCERT_CARD_DEFS.forEach((def) => {
      const cfg = CareerManager.getConcertModeConfig(def.tier, state.stage, state.fans);
      const blocker = this.getConcertBlocker(cfg);
      createOpt(def, cfg, !!blocker, blocker);
    });
  }

  private getConcertBlocker(cfg: ConcertModeConfig): string | undefined {
    const state = GameStateManager.getInstance().getState();
    if (state.stage < cfg.minStage) {
      return `Нужен этап ${cfg.minStage}.`;
    }
    if (state.fans < cfg.minFans) {
      return `Нужно минимум ${cfg.minFans} фанатов.`;
    }
    if (state.energy < cfg.energyCost) {
      return `Нужно энергии: ${cfg.energyCost}.`;
    }
    if (state.money < cfg.entryCost) {
      return `Нужно денег: $${cfg.entryCost}.`;
    }
    return undefined;
  }

  private launchConcertMode(tier: ConcertTier) {
    this.scene.pause();
    this.scene.launch('ConcertRunPanel', { tier });
  }
}
