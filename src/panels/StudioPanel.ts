import BasePanel from './BasePanel';
import { UIFactory } from '../ui/UIFactory';
import { GameStateManager } from '../core/GameStateManager';
import { TrackManager } from '../core/TrackManager';
import { RS } from '../ui/ResponsiveScale';
import { I18n } from '../i18n/I18n';
// import type { SetupSkillKey } from '../data/EquipmentConfig';

/*
const SETUP_SKILL_LABELS: Record<SetupSkillKey, string> = {
  text: I18n.t('Текст'),
  beatmaking: I18n.t('Биты'),
  flow: I18n.t('Флоу'),
  mixing: I18n.t('Сведение'),
  promotion: I18n.t('Промо'),
  visual: I18n.t('Визуал'),
  performance: I18n.t('Харизма'),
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
    const height = this.cameras.main.height;
    const isNarrow = RS.isMobile(width);
    const pad = RS.sidePad(width);
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const debt = gsm.getCreativeDebtSnapshot();
    const creativeBlocked = debt.blocked;
    const ownedItems = gsm.getOwnedEquipmentItems();
    const selectedFeat = gsm.getSelectedFeat();
    
    // Get track info
    const trackManager = TrackManager.getInstance();
    const bestTrack = trackManager.getBestTrack();
    const activeTracks = trackManager.getActivePostReleaseTracks();

    // ===== HEADER SECTION =====
    const headerFontSize = RS.titleFs(width);
    const sideFontSize = RS.captionFs(width);
    const headerY = Math.round(height * 0.028);

    this.add.text(pad, headerY, `⚡ ${state.energy}`, {
      fontFamily: 'Arial',
      fontSize: `${sideFontSize}px`,
      color: state.energy < 30 ? '#ff6b6b' : '#66ff99',
      fontStyle: 'bold',
    });

    this.add.text(width / 2, headerY + 2, '🎙️ СТУДИЯ', {
      fontFamily: 'Trebuchet MS',
      fontSize: `${headerFontSize}px`,
      color: '#7df6ff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width - pad, headerY, `$${state.money}`, {
      fontFamily: 'Arial',
      fontSize: `${sideFontSize}px`,
      color: '#ffd166',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    // ===== MAIN CARD =====
    const cardY = headerY + headerFontSize + Math.round(height * 0.02);
    const cardW = RS.contentW(width);
    const cardH = Math.round(height * (isNarrow ? 0.21 : 0.25));
    
    this.add.rectangle(width / 2, cardY + cardH / 2, cardW, cardH, 0x0f1428, 0.95)
      .setStrokeStyle(1.5, 0x3a4a7a, 0.8);

    // SKILLS inside card - 7 skills
    const skillNames = ['ТЕКСТ', 'БИТЫ', 'ФЛОУ', 'MIX', 'ВИЗУАЛ', 'ЛАЙВ', 'ПРОМО'];
    const skillKeys = ['text', 'beatmaking', 'flow', 'mixing', 'visual', 'performance', 'promotion'] as const;
    const skillColors = ['#ff5c8a', '#ffc857', '#50e3c2', '#64b5ff', '#c18cff', '#59f0d5', '#ff9b54'];
    const skillUsableW = cardW - 16;
    const skillSpacing = skillUsableW / 7;
    const skillStartX = width / 2 - cardW / 2 + 8 + skillSpacing / 2;
    // Responsive font: number shrinks on narrow screens
    const numFontSize = Math.max(14, Math.min(26, Math.round(skillSpacing * 0.68)));
    const labelFontSize = Math.max(8, Math.min(11, Math.round(skillSpacing * 0.28)));

    skillKeys.forEach((key, idx) => {
      const sx = skillStartX + skillSpacing * idx;
      const level = state.skills[key].level;
      
      this.add.text(sx, cardY + Math.round(cardH * 0.08), `${level}`, {
        fontFamily: 'Arial',
        fontSize: `${numFontSize}px`,
        color: skillColors[idx],
        fontStyle: 'bold',
      }).setOrigin(0.5);
      
      this.add.text(sx, cardY + Math.round(cardH * 0.08) + numFontSize + 2, skillNames[idx], {
        fontFamily: 'Arial',
        fontSize: `${labelFontSize}px`,
        color: '#7a8aaf',
      }).setOrigin(0.5);
    });

    this.add.rectangle(width / 2, cardY + Math.round(cardH * 0.08) + numFontSize + labelFontSize + 8, cardW - 40, 1, 0x3a4a7a, 0.5);

    // Info blocks — on narrow screens collapse into single column left-aligned
    const colY = cardY + Math.round(cardH * 0.38);
    const cardLeft = width / 2 - cardW / 2 + 10;
    const cardRight = width / 2 + cardW / 2 - 10;
    const infoFs = RS.captionFs(width);
    const subInfoFs = RS.tinyFs(width);

    if (isNarrow) {
      // Single compact row: equipment left, tracks right
      this.add.text(cardLeft, colY, '🎸 ' + (ownedItems.length > 0 ? `${ownedItems.length} предмета` : 'Нет оборудования'), {
        fontFamily: 'Arial', fontSize: `${infoFs}px`, color: '#9fffc0', fontStyle: 'bold',
      });
      if (bestTrack && bestTrack.result) {
        this.add.text(cardRight, colY, `🏆 ${bestTrack.name.substring(0, 10)}${bestTrack.name.length > 10 ? '..' : ''}`, {
          fontFamily: 'Arial', fontSize: `${infoFs}px`, color: '#ffd166', fontStyle: 'bold',
        }).setOrigin(1, 0);
        this.add.text(cardRight, colY + infoFs + 4, `${this.formatViews(bestTrack.result.views)} просм.`, {
          fontFamily: 'Arial', fontSize: `${subInfoFs}px`, color: '#9a9aae',
        }).setOrigin(1, 0);
      } else {
        this.add.text(cardRight, colY, '🏆 Нет релизов', {
          fontFamily: 'Arial', fontSize: `${infoFs}px`, color: '#6a6a7e',
        }).setOrigin(1, 0);
      }
    } else {
      const leftX = cardLeft;
      const rightX = cardRight;
      const listFs = RS.tinyFs(width);

      this.add.text(leftX, colY, '🎸 Оборудование', {
        fontFamily: 'Arial', fontSize: `${infoFs}px`, color: '#9fffc0', fontStyle: 'bold',
      });

      if (ownedItems.length > 0) {
        ownedItems.slice(0, 3).forEach((item, idx) => {
          this.add.text(leftX, colY + infoFs + 6 + idx * (listFs + 6), `${item.icon} ${item.title}`, {
            fontFamily: 'Arial', fontSize: `${listFs}px`, color: '#c8d2ff',
          });
        });
        if (ownedItems.length > 3) {
          this.add.text(leftX, colY + infoFs + 6 + 3 * (listFs + 6), `+${ownedItems.length - 3} ещё`, {
            fontFamily: 'Arial', fontSize: `${subInfoFs}px`, color: '#7a8aaf',
          });
        }
      } else {
        this.add.text(leftX, colY + infoFs + 12, '📱', { fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif', fontSize: '44px' });
        this.add.text(leftX, colY + infoFs + 64, 'Пока ничего', { fontFamily: 'Arial', fontSize: `${subInfoFs}px`, color: '#6a6a7e' });
      }

      this.add.text(rightX, colY, '🏆 Мои треки', {
        fontFamily: 'Arial', fontSize: `${infoFs}px`, color: '#ffd166', fontStyle: 'bold',
      }).setOrigin(1, 0);

      if (bestTrack && bestTrack.result) {
        this.add.text(rightX, colY + infoFs + 6, `Хит: ${bestTrack.name.substring(0, 12)}${bestTrack.name.length > 12 ? '...' : ''}`, {
          fontFamily: 'Arial', fontSize: `${listFs}px`, color: '#ffb3d9',
        }).setOrigin(1, 0);
        this.add.text(rightX, colY + infoFs + 6 + listFs + 6, `${this.formatViews(bestTrack.result.views)} просм.`, {
          fontFamily: 'Arial', fontSize: `${subInfoFs}px`, color: '#9a9aae',
        }).setOrigin(1, 0);
      } else {
        this.add.text(rightX, colY + infoFs + 12, '🎵', { fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif', fontSize: '44px' }).setOrigin(1, 0);
        this.add.text(rightX, colY + infoFs + 64, 'Нет релизов', { fontFamily: 'Arial', fontSize: `${listFs}px`, color: '#6a6a7e' }).setOrigin(1, 0);
      }
    }

    // Feat info
    if (selectedFeat) {
      this.add.text(width / 2, cardY + cardH - Math.round(cardH * 0.1), `✨ Фит: ${selectedFeat.name} ($${selectedFeat.fee})`, {
        fontFamily: 'Arial', fontSize: `${subInfoFs}px`, color: '#9fffc0',
      }).setOrigin(0.5);
    }

    // ===== CTA BUTTON =====
    const ctaGap = RS.cardGap(width, height);
    const ctaY = cardY + cardH + ctaGap + 8;
    const ctaFontSize = RS.buttonFs(width);
    const ctaPadX = Math.round(Math.max(20, width * 0.08));
    const ctaPadY = Math.round(Math.max(10, height * 0.014));
    const cta = this.add.text(width / 2, ctaY, 'СОБРАТЬ ТРЕК', {
      font: `bold ${ctaFontSize}px Trebuchet MS`,
      color: creativeBlocked ? '#7f859e' : '#0b0b0b',
      backgroundColor: creativeBlocked ? '#3c3f4f' : '#7df6ff',
      padding: { x: ctaPadX, y: ctaPadY },
    }).setOrigin(0.5);

    if (!creativeBlocked) {
      cta.setInteractive({ useHandCursor: true });
      cta.on('pointerover', () => cta.setBackgroundColor('#9affff'));
      cta.on('pointerout', () => cta.setBackgroundColor('#7df6ff'));
      cta.on('pointerdown', () => {
        if (gsm.getState().energy < 30) {
          UIFactory.createFeedbackToast(
            this, width / 2, RS.closeBtnY(height),
            I18n.t('НЕДОСТАТОЧНО ЭНЕРГИИ'), I18n.t('Нужно минимум 30⚡'), true,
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
          this, width / 2, RS.closeBtnY(height),
          I18n.t('ЗАБЛОКИРОВАНО'), I18n.t(`Погаси долг: $${debt.debt}`), true,
        );
      });
    }

    const ctaSubFs = RS.captionFs(width);
    this.add.text(width / 2, ctaY + ctaFontSize / 2 + ctaPadY + 6, creativeBlocked ? `⚠️ Долг $${debt.debt}` : '-30⚡', {
      fontFamily: 'Arial', fontSize: `${ctaSubFs}px`, color: creativeBlocked ? '#ff8fab' : '#7a8aaf',
    }).setOrigin(0.5);

    // ===== LOWER SECTION: active tracks + feat + ad + tips =====
    const canUseGearAd = gsm.canUseGearAd();
    const usesLeft = Math.max(0, 2 - state.gearAdsUsedInStage);
    // Determine if we should show the ad slot (50% chance each open, max 2 uses)
    const isRandomDropVisible = canUseGearAd && Math.random() < 0.5;
    const ADH = isRandomDropVisible ? 70 : 0; // reserved height for ad card inside lower block

    const lowerTop = ctaY + ctaFontSize / 2 + ctaPadY + ctaSubFs + 14;
    const lowerW = RS.contentW(width);
    const lowerX = RS.contentX(width);
    const safeBottom = RS.bottomSafe(height);
    const lowerH = height - safeBottom - lowerTop - 4;

    if (lowerH >= 48) {
      // Background card
      this.add.rectangle(width / 2, lowerTop + lowerH / 2, lowerW, lowerH, 0x0c1020, 0.88)
        .setStrokeStyle(1, 0x2a3050, 0.7).setOrigin(0.5);

      let yCur = lowerTop + 12;
      const rowFs = RS.captionFs(width);
      const lbFs  = RS.tinyFs(width);
      const lPad  = lowerX + 14;
      const rX = lowerX + lowerW - 14;
      // Available height excluding ad slot at bottom
      const contentH = lowerH - ADH - (ADH > 0 ? 8 : 0);

      // ── Feat row ──
      if (selectedFeat && yCur - lowerTop + lbFs + 4 < contentH) {
        this.add.text(lPad, yCur, `✨ Фит: ${selectedFeat.name}`, {
          fontFamily: 'Arial', fontSize: `${rowFs}px`, color: '#9fffc0', fontStyle: 'bold',
        });
        this.add.text(rX, yCur, `-$${selectedFeat.fee}`, {
          fontFamily: 'Arial', fontSize: `${rowFs}px`, color: '#ffd166',
        }).setOrigin(1, 0);
        yCur += rowFs + 8;
        this.add.rectangle(width / 2, yCur, lowerW - 20, 1, 0x2a3050, 0.7).setOrigin(0.5);
        yCur += 8;
      }

      // ── Active tracks ──
      if (activeTracks.length > 0 && yCur - lowerTop + lbFs + 6 < contentH) {
        this.add.text(lPad, yCur, `📈 В эфире (${activeTracks.length})`, {
          fontFamily: 'Arial', fontSize: `${lbFs}px`, color: '#8fb8ff', fontStyle: 'bold',
        });
        yCur += lbFs + 6;
        const maxShow = Math.max(1, Math.floor((contentH - (yCur - lowerTop) - 24) / (lbFs + 7)));
        activeTracks.slice(0, maxShow).forEach(t => {
          if (yCur - lowerTop + lbFs + 4 > contentH) return;
          const short = t.name.length > 14 ? t.name.substring(0, 13) + '…' : t.name;
          this.add.text(lPad + 8, yCur, `🎵 ${short}`, {
            fontFamily: 'Arial', fontSize: `${lbFs}px`, color: '#c8d0ff',
          });
          this.add.text(rX, yCur, `День ${t.postReleaseDay + 1}/4`, {
            fontFamily: 'Arial', fontSize: `${lbFs}px`, color: '#7a8aaf',
          }).setOrigin(1, 0);
          yCur += lbFs + 7;
        });
        if (yCur - lowerTop + 2 < contentH) {
          this.add.rectangle(width / 2, yCur + 2, lowerW - 20, 1, 0x2a3050, 0.7).setOrigin(0.5);
          yCur += 10;
        }
      }

      // ── Best track ──
      if (bestTrack?.result && yCur - lowerTop + lbFs + 4 < contentH) {
        const short = bestTrack.name.length > 16 ? bestTrack.name.substring(0, 15) + '…' : bestTrack.name;
        const views = bestTrack.result.views >= 1000
          ? `${(bestTrack.result.views / 1000).toFixed(1)}K`
          : String(bestTrack.result.views);
        this.add.text(lPad, yCur, `🏆 ${short}`, {
          fontFamily: 'Arial', fontSize: `${lbFs}px`, color: '#ffd166', fontStyle: 'bold',
        });
        this.add.text(rX, yCur, `${views} просм.`, {
          fontFamily: 'Arial', fontSize: `${lbFs}px`, color: '#9a9aae',
        }).setOrigin(1, 0);
        yCur += lbFs + 6;
      }

      // ── Equipment hint ──
      if (ownedItems.length === 0 && yCur - lowerTop + lbFs + 10 < contentH) {
        this.add.text(lPad, yCur, '💡 Купи оборудование — это повысит качество трека', {
          fontFamily: 'Arial', fontSize: `${lbFs}px`, color: '#6478a6',
          wordWrap: { width: lowerW - 28 },
        });
      }

      // ── Ad card pinned at bottom of lower block ──
      if (isRandomDropVisible && ADH > 0) {
        const adY = lowerTop + lowerH - ADH - 2;
        // Thin separator
        this.add.rectangle(width / 2, adY - 4, lowerW - 20, 1, 0x2a3050, 0.6).setOrigin(0.5);
        const adCardW = lowerW - 16;
        const adGearCard = UIFactory.createActionCard(
          this, lowerX + 8, adY, adCardW, ADH,
          '📦', 'Рекламный дроп', 'Бесплатный бит или девайс',
            `[СМОТРЕТЬ РЕКЛАМУ] (${usesLeft}/2)`, false,
          () => {
            if (!gsm.consumeGearAdUse()) {
              UIFactory.createFeedbackToast(this, width / 2, RS.closeBtnY(height), I18n.t('ЛИМИТ'), I18n.t('Исчерпан на эту фазу'), true);
              return;
            }
            const rewardBeat = Math.random() < 0.5;
            if (rewardBeat) gsm.addSkillExp('beatmaking', 35);
            else gsm.addSkillExp('mixing', 35);
            const leftAfter = Math.max(0, 2 - gsm.getState().gearAdsUsedInStage);
            UIFactory.createFeedbackToast(this, width / 2, RS.closeBtnY(height), I18n.t('НАГРАДА'), rewardBeat ? I18n.t(`+35 XP биты (${leftAfter}/2)`) : `+35 XP mix (${leftAfter}/2)`, false);
            this.time.delayedCall(700, () => this.scene.restart());
          }
        );
        this.add.existing(adGearCard);
      }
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
