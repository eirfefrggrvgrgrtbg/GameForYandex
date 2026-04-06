import Phaser from 'phaser';
import { GameStateManager } from '../core/GameStateManager';
import type { PlayerState } from '../core/PlayerState';

const SKILL_INFO: Record<keyof PlayerState['skills'], { name: string; desc: string; color: number; minigame: string }> = {
  text:        { name: '✍️ Текст',        desc: 'Качество текстов трека. Влияет на успех релиза.', color: 0xff4488, minigame: 'TapGame' },
  flow:        { name: '🎤 Флоу',         desc: 'Чистота ритма. Даёт шанс трека войти в тренды.', color: 0x00ff88, minigame: 'TimingGame' },
  beatmaking:  { name: '🎹 Биты',         desc: 'Качество инструментала. Основа любого трека.', color: 0xffcc00, minigame: 'SequenceGame' },
  mixing:      { name: '🎚️ Сведение',     desc: 'Финальное качество трека. Устраняет "деревянный" звук.', color: 0x4488ff, minigame: 'TimingGame' },
  visual:      { name: '📸 Визуал',       desc: 'Привлекательность обложек и клипов.', color: 0xaa88ff, minigame: 'SequenceGame' },
  promotion:   { name: '📣 Промо',        desc: 'Эффективность рекламы. Быстрее растут фанаты.', color: 0xff8844, minigame: 'TapGame' },
  performance: { name: '🎭 Перфоманс',   desc: 'Успех концертов и туров. Зарплата больше.', color: 0x44ffdd, minigame: 'HoldZoneGame' },
};

export default class SkillsPanel extends Phaser.Scene {
  constructor() {
    super('SkillsPanel');
  }

  create() {
    const { width, height } = this.cameras.main;

    // Dimmed background
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setInteractive();
    bg.on('pointerdown', () => {}); // eat clicks

    // Panel
    this.add.rectangle(width / 2, height / 2, width * 0.95, height * 0.9, 0x0d0d1e).setOrigin(0.5)
      .setStrokeStyle(2, 0x333355);

    this.add.text(width / 2, 28, '🏆 НАВЫКИ', {
      font: 'bold 22px Arial', color: '#ffffff'
    }).setOrigin(0.5);

    // Close button
    const close = this.add.text(width - 20, 20, '✕', {
      font: 'bold 22px Arial', color: '#888'
    }).setOrigin(1, 0).setInteractive();
    close.on('pointerdown', () => {
      this.scene.stop();
      this.scene.resume('HubScene');
    });

    // Scrollable skill list
    const state = GameStateManager.getInstance().getState();
    const keys = Object.keys(SKILL_INFO) as (keyof PlayerState['skills'])[];
    let startY = 60;
    const rowH = 76;

    keys.forEach((key, i) => {
      const info = SKILL_INFO[key];
      const skill = state.skills[key];
      const y = startY + i * rowH;

      const expNeeded = skill.level * 100;
      const pct = skill.exp / expNeeded;

      // Row bg
      this.add.rectangle(width / 2, y + rowH / 2 - 4, width * 0.9, rowH - 6, 0x111122, 0.8)
        .setOrigin(0.5).setStrokeStyle(1, 0x222244);

      // Skill name + level
      this.add.text(18, y + 10, info.name, {
        font: 'bold 14px Arial', color: `#${info.color.toString(16).padStart(6, '0')}`
      });
      this.add.text(width - 18, y + 10, `Ур. ${skill.level}`, {
        font: 'bold 14px Arial', color: '#fff'
      }).setOrigin(1, 0);

      // Desc
      this.add.text(18, y + 30, info.desc, {
        font: '11px Arial', color: '#777', wordWrap: { width: width - 36 }
      });

      // XP bar background
      this.add.rectangle(18, y + 56, width - 36, 10, 0x111133).setOrigin(0, 0.5);
      // XP bar fill
      this.add.rectangle(18, y + 56, Math.max(4, (width - 36) * pct), 10, info.color, 0.9).setOrigin(0, 0.5);
      // XP label
      this.add.text(width - 18, y + 62, `${skill.exp} / ${expNeeded} XP`, {
        font: '10px Arial', color: '#555'
      }).setOrigin(1, 1);

      // Train mini-game button
      const btnX = width - 70;
      const trainBtn = this.add.text(btnX, y + 10, '▶ Прокачать', {
        font: '11px Arial', color: '#000',
        backgroundColor: `#${info.color.toString(16).padStart(6, '0')}`,
        padding: { x: 6, y: 4 }
      }).setOrigin(0.5, 0).setInteractive();

      trainBtn.on('pointerdown', () => {
        this.launchMinigame(key, info.minigame, skill.level);
      });
    });
  }

  private launchMinigame(skillKey: keyof PlayerState['skills'], gameName: string, level: number) {
    const state = GameStateManager.getInstance().getState();
    if (state.energy < 15) {
      // Not enough energy — simple alert via quick text
      const { width, height } = this.cameras.main;
      const toast = this.add.text(width / 2, height - 60, 'Мало энергии для тренировки!', {
        font: '14px Arial', color: '#ff4444', backgroundColor: '#110000', padding: { x: 10, y: 6 }
      }).setOrigin(0.5);
      this.tweens.add({ targets: toast, alpha: 0, delay: 1500, duration: 500, onComplete: () => toast.destroy() });
      return;
    }

    this.scene.launch(gameName, {
      config: { targetSkill: skillKey, baseExp: 50 + level * 5, skillLevel: level },
      onComplete: (_exp: number, _grade: string) => {
        // Deduct energy
        const gsm = GameStateManager.getInstance();
        gsm.applyActionEffects(15, {});
        // Refresh this panel
        this.scene.restart();
      }
    });
  }
}
