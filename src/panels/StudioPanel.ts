import BasePanel from './BasePanel';
import { UIFactory } from '../ui/UIFactory';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
// import type { SetupSkillKey } from '../data/EquipmentConfig';

/*
const SETUP_SKILL_LABELS: Record<SetupSkillKey, string> = {
  text: 'Текст',
  beatmaking: 'Биты',
  flow: 'Флоу',
  mixing: 'Сведение',
  promotion: 'Промо',
  visual: 'Визуал',
  performance: 'Харизма',
};
*/

export default class StudioPanel extends BasePanel {
  constructor() {
    super('StudioPanel', '');  // No title - we render our own
    this.isActionsAutoRendered = false;
    this.actionStartY = 280;
  }

  /*
  private getReadinessScore(): number {
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const setupBonuses = gsm.getSetupBonuses();
    const avgSkill =
      (state.skills.text.level +
        state.skills.beatmaking.level +
        state.skills.flow.level +
        state.skills.mixing.level +
        state.skills.promotion.level) /
      5;
    const setupBoost = Object.values(setupBonuses).reduce((acc, value) => acc + value, 0) / 4;
    return Phaser.Math.Clamp(Math.round(avgSkill * 14 + setupBoost * 10), 5, 100);
  }

  private getReadinessLabel(score: number): string {
    if (score >= 82) return 'Топ-форма: можно собирать серьёзный релиз';
    if (score >= 64) return 'Уверенный уровень: есть шансы на сильный дроп';
    if (score >= 46) return 'Рабочая форма: трек будет крепким, но без вау-эффекта';
    return 'Сыровато: лучше подтянуть навыки перед записью';
  }

  private getVibeHint(score: number, hasFeat: boolean): string {
    if (score >= 80 && hasFeat) return 'Вайб: неоновый хит с потенциалом вируса';
    if (score >= 80) return 'Вайб: мощный сольный релиз';
    if (score >= 60 && hasFeat) return 'Вайб: уверенный бэнгер с поддержкой фита';
    if (score >= 60) return 'Вайб: ровный городской сингл';
    if (hasFeat) return 'Вайб: фит может вытянуть сырую идею';
    return 'Вайб: черновой скетч, нужен апгрейд';
  }
  */

  create() {
    super.create();
    this.applyMusicBackground();

    const width = this.cameras.main.width;
    // const height = this.cameras.main.height; // unused
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const debt = gsm.getCreativeDebtSnapshot();
    const creativeBlocked = debt.blocked;
    const ownedItems = gsm.getOwnedEquipmentItems();
    const selectedFeat = gsm.getSelectedFeat();
    
    // Get track info
    const trackManager = TrackManager.getInstance();
    const bestTrack = trackManager.getBestTrack();
    // const allTracks = trackManager.getAllTracks();
    // const latestTrack = allTracks.length > 0 ? allTracks[allTracks.length - 1] : null; // unused

    // ===== HEADER SECTION =====
    // Energy (left) - BIGGER
    this.add.text(24, 24, `⚡ ${state.energy}`, {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: state.energy < 30 ? '#ff6b6b' : '#66ff99',
      fontStyle: 'bold',
    });

    // Title (center)
    this.add.text(width / 2, 32, '🎙️ СТУДИЯ', {
      fontFamily: 'Trebuchet MS',
      fontSize: '24px',
      color: '#7df6ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Money (right)
    this.add.text(width - 24, 24, `$${state.money}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    // ===== MAIN CARD =====
    const cardY = 75;
    const cardW = Math.min(width - 40, 500);
    const cardH = 210;
    
    // Card background
    this.add.rectangle(width / 2, cardY + cardH / 2, cardW, cardH, 0x0f1428, 0.95)
      .setStrokeStyle(1.5, 0x3a4a7a, 0.8);

    // SKILLS inside card - 7 skills matching SkillsPanel
    const skillNames = ['ТЕКСТ', 'БИТЫ', 'ФЛОУ', 'MIX', 'ВИЗУАЛ', 'ЛАЙВ', 'ПРОМО'];
    const skillKeys = ['text', 'beatmaking', 'flow', 'mixing', 'visual', 'performance', 'promotion'] as const;
    const skillColors = ['#ff5c8a', '#ffc857', '#50e3c2', '#64b5ff', '#c18cff', '#59f0d5', '#ff9b54'];
    const skillStartX = width / 2 - cardW / 2 + 20;
    const skillSpacing = (cardW - 40) / 7;

    skillKeys.forEach((key, idx) => {
      const sx = skillStartX + skillSpacing * idx + skillSpacing / 2;
      const level = state.skills[key].level;
      
      // Skill level (big number)
      this.add.text(sx, cardY + 19, `${level}`, {
        fontFamily: 'Arial',
        fontSize: '28px',
        color: skillColors[idx],
        fontStyle: 'bold',
      }).setOrigin(0.5);
      
      // Skill name (small)
      this.add.text(sx, cardY + 44, skillNames[idx], {
        fontFamily: 'Arial',
        fontSize: '10px',
        color: '#7a8aaf',
      }).setOrigin(0.5);
    });

    // Divider line
    this.add.rectangle(width / 2, cardY + 58, cardW - 40, 1, 0x3a4a7a, 0.5);

    // Side info blocks: fixed to screen edges with ~10px padding.
    const leftX = 10;
    const rightX = width - 10;
    const colY = cardY + 72;

    // LEFT: EQUIPMENT - BIGGER
    this.add.text(leftX, colY, '🎸 Оборудование', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#9fffc0',
      fontStyle: 'bold',
    });

    if (ownedItems.length > 0) {
      ownedItems.slice(0, 3).forEach((item, idx) => {
        this.add.text(leftX, colY + 20 + idx * 18, `${item.icon} ${item.title}`, {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#c8d2ff',
        });
      });
      if (ownedItems.length > 3) {
        this.add.text(leftX, colY + 20 + 3 * 18, `+${ownedItems.length - 3} ещё`, {
          fontFamily: 'Arial',
          fontSize: '11px',
          color: '#7a8aaf',
        });
      }
    } else {
      // Empty equipment - emphasize mobile-only setup with a big phone emoji.
      this.add.text(leftX, colY + 28, '📱', {
        fontFamily: 'Segoe UI Emoji',
        fontSize: '52px',
      });
      this.add.text(leftX, colY + 88, 'Пока ничего', {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#6a6a7e',
      });
    }

    // RIGHT: TRACKS - BIGGER
    this.add.text(rightX, colY, '🏆 Мои треки', {
      fontFamily: 'Arial',
      fontSize: '13px',
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    if (bestTrack && bestTrack.result) {
      this.add.text(rightX, colY + 20, `Хит: ${bestTrack.name.substring(0, 12)}${bestTrack.name.length > 12 ? '...' : ''}`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#ffb3d9',
      }).setOrigin(1, 0);
      this.add.text(rightX, colY + 38, `${this.formatViews(bestTrack.result.views)} просм.`, {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#9a9aae',
      }).setOrigin(1, 0);
    } else {
      this.add.text(rightX, colY + 28, '🎵', {
        fontFamily: 'Segoe UI Emoji',
        fontSize: '44px',
      }).setOrigin(1, 0);
      this.add.text(rightX, colY + 84, 'Нет релизов', {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#6a6a7e',
      }).setOrigin(1, 0);
    }

    // Feat info
    if (selectedFeat) {
      this.add.text(width / 2, cardY + cardH - 25, `✨ Фит: ${selectedFeat.name} ($${selectedFeat.fee})`, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#9fffc0',
      }).setOrigin(0.5);
    }

    // ===== CTA BUTTON =====
    const ctaY = cardY + cardH + 30;
    const cta = this.add.text(width / 2, ctaY, 'СОБРАТЬ ТРЕК', {
      font: 'bold 22px Trebuchet MS',
      color: creativeBlocked ? '#7f859e' : '#0b0b0b',
      backgroundColor: creativeBlocked ? '#3c3f4f' : '#7df6ff',
      padding: { x: 28, y: 12 },
    }).setOrigin(0.5);

    if (!creativeBlocked) {
      cta.setInteractive({ useHandCursor: true });
      cta.on('pointerover', () => cta.setBackgroundColor('#9affff'));
      cta.on('pointerout', () => cta.setBackgroundColor('#7df6ff'));
      cta.on('pointerdown', () => {
        if (gsm.getState().energy < 30) {
          UIFactory.createFeedbackToast(
            this,
            width / 2,
            this.cameras.main.height - 95,
            'НЕДОСТАТОЧНО ЭНЕРГИИ',
            'Нужно минимум 30⚡',
            true,
          );
          return;
        }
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
          'ЗАБЛОКИРОВАНО',
          `Погаси долг: $${debt.debt}`,
          true,
        );
      });
    }

    this.add.text(width / 2, ctaY + 32, creativeBlocked ? `⚠️ Долг $${debt.debt}` : '-30⚡', {
      fontFamily: 'Arial', fontSize: '16px', color: creativeBlocked ? '#ff8fab' : '#7a8aaf',
    }).setOrigin(0.5);

    const canUseGearAd = gsm.canUseGearAd();
    const isRandomDropVisible = canUseGearAd && Math.random() < 0.5;
    if (isRandomDropVisible) {
      const usesLeft = Math.max(0, 2 - state.gearAdsUsedInStage);
      const adCardW = Math.min(width - 40, 480);
      const adCardY = ctaY + 80;
      const adGearCard = UIFactory.createActionCard(
        this, width / 2, adCardY, adCardW, 70,
        '📦', 'Рекламный дроп', 'Бесплатный бит или девайс', `[СМОТРЕТЬ РЕКЛАМУ] (${usesLeft}/2)`, false,
        () => {
          if (!gsm.consumeGearAdUse()) {
            UIFactory.createFeedbackToast(this, width / 2, this.cameras.main.height - 95, 'ЛИМИТ', 'Исчерпан на эту фазу', true);
            return;
          }
          const rewardBeat = Math.random() < 0.5;
          if (rewardBeat) gsm.addSkillExp('beatmaking', 35);
          else gsm.addSkillExp('mixing', 35);
          const leftAfter = Math.max(0, 2 - gsm.getState().gearAdsUsedInStage);
          UIFactory.createFeedbackToast(this, width / 2, this.cameras.main.height - 95, 'НАГРАДА', rewardBeat ? `+35 XP биты (${leftAfter}/2)` : `+35 XP mix (${leftAfter}/2)`, false);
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

  private formatViews(views: number): string {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    }
    if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  }

  /*
  private formatSetupSummary(bonuses: Record<SetupSkillKey, number>): string {
    const parts = Object.entries(bonuses)
      .filter(([, value]) => value > 0)
      .map(([skill, value]) => `${SETUP_SKILL_LABELS[skill as SetupSkillKey]} +${value}`);

    return parts.slice(0, 3).join(' • ');
  }
  */
}
