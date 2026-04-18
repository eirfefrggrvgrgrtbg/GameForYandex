import BasePanel from './BasePanel';
import { I18n, SupportedLocale } from '../i18n/I18n';

export default class SettingsPanel extends BasePanel {
  constructor() {
    super('SettingsPanel', I18n.t('settings.title'));
    this.isActionsAutoRendered = false;
  }

  create() {
    this.panelTitle = I18n.t('settings.title');
    super.create();

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const centerX = width / 2;
    const panelW = Math.min(width - 36, 560);
    const startY = Math.max(80, height * 0.20);
    const step1 = Math.max(50, height * 0.12);
    const step2 = Math.max(40, height * 0.08);

    const isMuted = this.sound.mute;
    const toggleBtn = this.add.text(centerX, startY, isMuted ? I18n.t('settings.sound.on') : I18n.t('settings.sound.off'), {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Math.max(14, Math.min(18, Math.round(width * 0.04)))}px`,
      color: '#ffffff',
      backgroundColor: isMuted ? '#8b5cf6' : '#9d4edd',
      padding: { x: 20, y: 10 },
      wordWrap: { width: panelW - 40 },
      align: 'center',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    toggleBtn.on('pointerdown', () => {
      this.sound.mute = !this.sound.mute;
      const muted = this.sound.mute;
      toggleBtn.setText(muted ? I18n.t('settings.sound.on') : I18n.t('settings.sound.off'));
      toggleBtn.setBackgroundColor(muted ? '#8b5cf6' : '#9d4edd');
    });

    this.add.text(centerX, startY + step1, I18n.t('settings.language'), {
      fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
      fontSize: `${Math.max(16, Math.min(22, Math.round(width * 0.05)))}px`,
      color: '#e0aaff',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5);

    const locales = I18n.getSupportedLocales();
    const gap = 8;
    const cols = width < 520 ? 2 : 4;
    const btnW = Math.floor((panelW - gap * (cols - 1)) / cols);
    const btnH = Math.max(38, Math.round(height * 0.065));
    const gridW = btnW * cols + gap * (cols - 1);
    const gridX = centerX - gridW / 2;
    const gridY = startY + step1 + step2;

    locales.forEach((locale, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      this.addLocaleButton(
        gridX + col * (btnW + gap),
        gridY + row * (btnH + gap),
        btnW,
        btnH,
        locale,
      );
    });

    const hintY = gridY + Math.ceil(locales.length / cols) * (btnH + gap) + 18;
    this.add.text(centerX, hintY, `${I18n.t('settings.languageHint')}\n${I18n.t('settings.restartHint')}`, {
      fontFamily: 'Arial',
      fontSize: `${Math.max(12, Math.min(15, Math.round(width * 0.032)))}px`,
      color: '#b9b6cf',
      align: 'center',
      wordWrap: { width: panelW },
      lineSpacing: 4,
    }).setOrigin(0.5, 0);
  }

  private addLocaleButton(x: number, y: number, width: number, height: number, locale: SupportedLocale) {
    const active = I18n.getLocale() === locale;
    const bg = this.add.rectangle(x, y, width, height, active ? 0x4c1d95 : 0x252033, 1).setOrigin(0);
    bg.setStrokeStyle(1, active ? 0xe0aaff : 0x5b5278, active ? 1 : 0.75);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      I18n.setLocale(locale);
      this.applyLocaleChange();
    });

    this.add.text(x + width / 2, y + height / 2, I18n.getLocaleLabel(locale), {
      fontFamily: 'Arial',
      fontSize: `${Math.max(12, Math.min(15, Math.floor(width / 7)))}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center',
      wordWrap: { width: width - 8 },
    }).setOrigin(0.5);
  }

  private applyLocaleChange() {
    const gsm = import('../core/GameStateManager').then(m => {
      const gsmInst = m.GameStateManager.getInstance();
      if (gsmInst && typeof gsmInst.save === 'function') {
         gsmInst.save();
      }
      setTimeout(() => {
        window.location.reload();
      }, 100);
    });
  }
}
