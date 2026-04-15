import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import { ActionsConfig } from '../data/ActionsConfig';
import { UIFactory } from '../ui/UIFactory';
import { RS } from '../ui/ResponsiveScale';
import type { PlayerState } from '../core/PlayerState';
import { I18n } from '../i18n/I18n';

export default class BasePanel extends Phaser.Scene {
  protected panelTitle: string;
  protected isActionsAutoRendered: boolean = true;
  private resizeBound = false;

  constructor(key: string, title: string) {
    super(key);
    this.panelTitle = title;
  }

  create() {
    if (GameStateManager.getInstance().isDayEndPending()) {
      this.scene.stop();
      if (!this.scene.isActive('EndOfDayPanel')) {
        this.scene.launch('EndOfDayPanel');
      }
      return;
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    if (!this.resizeBound) {
      this.resizeBound = true;
      this.scale.on('resize', this.handleResize, this);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      });
    }

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x070911, 0x120a1f, 0x1f1233, 0x09070f, 1);
    bg.fillRect(0, 0, width, height);

    this.add.rectangle(0, 0, width, height, 0x000000, 0.32).setOrigin(0);
    this.add.rectangle(width / 2, 0, width, 4, 0x9d4edd, 0.95).setOrigin(0.5, 0);

    const glow = this.add.graphics();
    glow.fillStyle(0x7b2cbf, 0.08);
    glow.fillCircle(width * 0.2, height * 0.26, Math.min(180, width * 0.3));
    glow.fillStyle(0x3a86ff, 0.06);
    glow.fillCircle(width * 0.82, height * 0.72, Math.min(220, width * 0.35));

    UIFactory.createHeader(this, this.panelTitle, width);

    if (this.isActionsAutoRendered) {
      this.renderActions(width, height);
    }

    UIFactory.createCloseButton(this, width, height, I18n.t(I18n.t('НАЗАД')), () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });
  }

  private handleResize() {
    this.scene.restart();
  }

  protected actionStartY: number = 0.16;

  private resolveActionStartY(height: number): number {
    if (this.actionStartY <= 1) {
      return Math.round(height * this.actionStartY);
    }
    return this.actionStartY;
  }

  protected renderActions(width: number, height: number) {
    const panelKey = this.scene.key; 
    const state = GameStateManager.getInstance().getState();
    const actionsForPanel = ActionsConfig.filter((action) => {
      if (action.panel !== panelKey) return false;
      const isRelevantPhase = action.allowedPhases.includes(state.phase);
      const isRelevantStage = state.stage >= action.minStage;
      return isRelevantPhase && isRelevantStage;
    });

    const startY = this.resolveActionStartY(height);
    const cardHeight = RS.cardH(width, height);
    const rowGap = RS.cardGap(width, height);

    if (actionsForPanel.length === 0) {
      this.add.text(width / 2, startY + 50, I18n.t(I18n.t('Сейчас здесь нет релевантных действий.')), {
        fontFamily: 'Arial', fontSize: `${RS.captionFs(width)}px`, color: '#8a84a5', align: 'center',
        wordWrap: { width: RS.contentW(width) },
      }).setOrigin(0.5);
      return;
    }

    const scrollContainer = this.add.container(0, startY);
    let currentY = 0;

    actionsForPanel.forEach((action) => {
      const blockers = this.getActionBlockers(action, state);
      const canExecute = blockers.length === 0;
      
      let effectText = ``;
      if (action.energyCost) effectText += `ЭН -${action.energyCost} `;
      if (action.effect.money !== undefined) effectText += `$ ${(action.effect.money > 0 ? '+' : '')}${action.effect.money} `;
      if (action.effect.stress !== undefined) effectText += `Стресс ${(action.effect.stress > 0 ? '+' : '')}${action.effect.stress} `;
      if (action.effect.mood !== undefined) effectText += `Настр ${(action.effect.mood > 0 ? '+' : '')}${action.effect.mood} `;

      const cw = RS.contentW(width);
      const cx = RS.contentX(width);
      const card = UIFactory.createActionCard(
        this, cx, currentY, cw, cardHeight,
        '•', action.shortName || action.name, action.description, effectText,
        !canExecute,
        () => {
          this.executeAction(action.id);
        }
      );

      scrollContainer.add(card);

      if (!canExecute) {
        const reason = blockers[0];
        
        const rTxt = this.add.text(width / 2, currentY + cardHeight - 16, reason, {
          fontFamily: 'Arial', fontSize: `${RS.tinyFs(width)}px`, color: '#ff5555'
        }).setOrigin(0.5);
        scrollContainer.add(rTxt);
      }

      currentY += cardHeight + rowGap;
    });
    
    // Scroll mask: room for close button
    const bottomInset = height - RS.closeBtnY(height) + 20;
    const maskRect = this.make.graphics();
    maskRect.fillStyle(0xffffff);
    maskRect.fillRect(0, startY, width, height - startY - bottomInset);
    scrollContainer.setMask(maskRect.createGeometryMask());

    const dragZone = this.add.zone(width / 2, height / 2, width, height).setInteractive();
    let dragStartY = 0;
    let cardStartY = 0;
    
    dragZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      dragStartY = pointer.y;
      cardStartY = scrollContainer.y;
    });

    dragZone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      let dy = pointer.y - dragStartY;
      let newY = cardStartY + dy;
      
      if (newY > startY) newY = startY;
      const minY = startY - Math.max(0, currentY - (height - startY - bottomInset));
      if (newY < minY) newY = minY; 
      
      scrollContainer.y = newY;
    });
  }

  private getActionBlockers(action: (typeof ActionsConfig)[number], state: PlayerState): string[] {
    const blockers: string[] = [];

    if (state.energy < action.energyCost) {
      blockers.push(`РќСѓР¶РЅРѕ СЌРЅРµСЂРіРёРё ${action.energyCost}`);
    }

    const requiredMoney = action.minMoney ?? Math.max(0, -(action.effect.money ?? 0));
    if (requiredMoney > 0 && state.money < requiredMoney) {
      blockers.push(`РќСѓР¶РЅРѕ $${requiredMoney}`);
    }

    if (action.minSkills) {
      Object.entries(action.minSkills).forEach(([skillKey, neededLevel]) => {
        if (!neededLevel || neededLevel <= 0) return;
        const level = state.skills[skillKey as keyof PlayerState['skills']]?.level ?? 0;
        if (level < neededLevel) {
          blockers.push(`РќСѓР¶РµРЅ ${this.getSkillName(skillKey as keyof PlayerState['skills'])} СѓСЂ. ${neededLevel}`);
        }
      });
    }

    return blockers;
  }

  private getSkillName(skillKey: keyof PlayerState['skills']): string {
    const skillNames: Record<keyof PlayerState['skills'], string> = {
      text: I18n.t(I18n.t('Текст')),
      flow: I18n.t(I18n.t('Флоу')),
      beatmaking: I18n.t(I18n.t('Биты')),
      mixing: I18n.t(I18n.t('Сведение')),
      visual: I18n.t(I18n.t('Визуал')),
      promotion: I18n.t(I18n.t('Промо')),
      performance: I18n.t(I18n.t('Харизма')),
      schoolStudy: I18n.t(I18n.t('Учёба')),
    };
    return skillNames[skillKey];
  }

  private executeAction(actionId: string) {
    const action = ActionsConfig.find(a => a.id === actionId);
    if (!action) return;
    const state = GameStateManager.getInstance().getState();
    const blockers = this.getActionBlockers(action, state);
    if (blockers.length > 0) {
      UIFactory.createFeedbackToast(
        this,
        this.cameras.main.width / 2,
        RS.closeBtnY(this.cameras.main.height) - 40,
        I18n.t(I18n.t('Действие недоступно')),
        blockers[0],
        true,
      );
      return;
    }
    
    const gsm = GameStateManager.getInstance();
    const dayEnded = gsm.applyActionEffects(action.energyCost, action.effect);
    
    if (action.skillExp) {
      for (const [key, xp] of Object.entries(action.skillExp)) {
        if (xp && xp > 0) {
          // Add skill xp
          gsm.addSkillExp(key as keyof import('../core/PlayerState').PlayerState['skills'], xp);
        }
      }
    }

    let toastText = `РЈСЃРїРµС€РЅРѕ: ${action.name}`;
    let subText = action.feedback || I18n.t(I18n.t('Действие выполнено.'));
    
    UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, RS.closeBtnY(this.cameras.main.height) - 40, toastText, subText);

    if (dayEnded) {
      this.scene.stop();
      return;
    }
    
    this.time.delayedCall(800, () => {
      // Re-render
      this.children.removeAll();
      this.create();
    });
  }
}
