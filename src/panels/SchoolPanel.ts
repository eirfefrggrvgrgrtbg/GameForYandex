import { GameStateManager } from '../core/GameStateManager';
import BasePanel from './BasePanel';
import { getDaysUntilNextStage1Control, getDaysUntilStage1Final } from '../data/SchoolTimeline';

export default class SchoolPanel extends BasePanel {
  constructor() {
    super('SchoolPanel', 'ШКОЛА И ПОДГОТОВКА');
    this.actionStartY = 160; // Move down below the info box
  }

  create() {
    super.create(); // Does the standard UIFactory background, title, and actions!

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const state = GameStateManager.getInstance().getState();

    // Check if player graduated or not
    if (state.stage > 1) {
      this.add.text(width / 2, height / 2 - 50, 'Слава богу,\nэти стены остались в прошлом.', {
        fontFamily: '"Helvetica Neue", Helvetica, sans-serif', fontSize: '18px', color: '#88ffaa', fontStyle: 'italic', align: 'center'
      }).setOrigin(0.5);
    } else {
      const daysUntilControl = getDaysUntilNextStage1Control(state.day);
      const daysUntilFinals = getDaysUntilStage1Final(state.day);

      let tension = 'Все спокойно... пока что';
      if (daysUntilControl !== null && daysUntilControl <= 3) tension = 'В воздухе пахнет паникой';
      if (daysUntilControl === 0) tension = 'КОНТРОЛЬНАЯ СЕГОДНЯ. БОЖЕ.';
      if (daysUntilControl === null && daysUntilFinals <= 1) tension = 'ИТОГОВЫЙ ЭКЗАМЕН НА ПОРОГЕ.';

      const controlLabel = daysUntilControl === null ? 'больше не будет' : `через ${daysUntilControl} дн.`;
      const infoStr = `Контрольная: ${controlLabel} | Финал: через ${daysUntilFinals} дн.\nГолова варит на: ${state.studyReadiness}%.\n` + tension;
      
      const infoBox = this.add.graphics();
      infoBox.fillStyle(0x131122, 0.9);
      infoBox.fillRoundedRect(width / 2 - 150, 70, 300, 80, 12);
      infoBox.lineStyle(1.5, (daysUntilControl !== null && daysUntilControl <= 3) ? 0xff4081 : 0x7b2cbf, 0.8);
      infoBox.strokeRoundedRect(width / 2 - 150, 70, 300, 80, 12);

      this.add.text(width / 2, 110, infoStr, {
        fontFamily: 'monospace', fontSize: '13px', color: (daysUntilControl !== null && daysUntilControl <= 3) ? '#ff80ab' : '#b2dfdb', align: 'center'
      }).setOrigin(0.5);
    }
  }
}
