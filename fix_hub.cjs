const fs = require('fs');
let code = fs.readFileSync('src/scenes/HubScene.ts', 'utf8');

const regexHUD = /private updateHUDText\(\) \{[\s\S]*?\} else if \(gsm.getStoryObjectiveText\(\)\) \{/m;

const replacement = `private updateHUDText() {
    const width = this.cameras.main.width;
    const isXS = RS.isMobile(width);
    const gsm = GameStateManager.getInstance();
    const state = gsm.getState();
    const burnoutActive = gsm.isBurnoutActive(state);
    
    // Using simple translation lookup since those are core tokens
    const phaseTranslate = {
      'Morning': I18n.t('Утро'),
      'Day': I18n.t('День'),
      'Evening': I18n.t('Вечер')
    };
    const phaseStr = phaseTranslate[state.phase] || I18n.t('Утро');

    const stageName = isXS
      ? this.getCompactStageName(state.stage)
      : I18n.t(StageProgression.getStageInfoByLevel(state.stage).nameRu);
      
    const topLine = isXS
      ? \`\${I18n.t('Д')}\${state.day} | \${phaseStr.toUpperCase()} | \${stageName.toUpperCase()}\`
      : \`\${I18n.t('ДЕНЬ')} \${state.day} | \${phaseStr.toUpperCase()} | \${stageName.toUpperCase()}\`;
    this.TopPhaseStageText.setText(topLine);

    const debtPart = state.livingCostDebt > 0 ? \` | \${I18n.t('Долг')} $\${state.livingCostDebt}\` : '';
    this.moneyText.setText(isXS ? \`💵 $\${state.money}\${debtPart}\` : \`💵 \${I18n.t('Деньги:')} $\${state.money}\${debtPart}\`);
    this.energyText.setText(isXS ? \`⚡ \${state.energy}/100\` : \`⚡ \${I18n.t('Энергия:')} \${state.energy}/100\`);
    
    if (state.stage === 1 && state.examsPassed === 0) {
      const daysToControl = getDaysUntilNextStage1Control(state.day);
      const daysToFinal = getDaysUntilStage1Final(state.day);
      const controlLabel = daysToControl === null
        ? \`\${I18n.t('финал')} \${daysToFinal}\${I18n.t('д')}\`
        : daysToControl === 0
          ? I18n.t('сегодня')
          : \`\${daysToControl}\${I18n.t('д')}\`;

      this.studyText.setText(
        isXS
          ? \`📚 \${state.studyReadiness}% | 📝 \${controlLabel}\`
          : \`📚 \${I18n.t('Учёба:')} \${state.studyReadiness}% | \${I18n.t('Контр.:')} \${controlLabel}\`
      );
    } else {
      this.studyText.setText(isXS ? \`📚 \${I18n.t('Выпуск: ✔')}\` : \`📚 \${I18n.t('Школа: окончена')}\`);
    }

    const burnoutSuffix = burnoutActive ? \` | 🔥 \${I18n.t('ВЫГОРАНИЕ')}\` : '';
    this.moodText.setText(
      isXS
        ? \`😊 \${state.mood}% 😰 \${state.stress}%\`
        : \`😊 \${I18n.t('Настр.:')} \${state.mood}% | 😰 \${I18n.t('Стресс:')} \${state.stress}%\${burnoutSuffix}\`
    );

    let fDisplay = state.fans.toString();
    if (state.fans >= 1000000) {
      fDisplay = \`\${Math.floor(state.fans / 1000000)}M\`;
    } else if (state.fans >= 1000) {
      fDisplay = (state.fans / 1000).toFixed(1) + 'K';
    }
    this.fansText.setText(isXS ? \`👥 \${fDisplay}\` : \`👥 \${I18n.t('Фанаты:')} \${fDisplay}\`);
    this.popText.setText(isXS ? \`⭐ \${state.popularity}%\` : \`🌟 \${I18n.t('Популярность:')} \${state.popularity}%\`);

    if (state.creativeDebtLock && state.livingCostDebt > 0) {
      this.messageText.setText(\`⚠ \${I18n.t('Оплати жильё')} ($\${state.livingCostDebt}), \${I18n.t('иначе запись треков заблокирована.')}\`);
    } else if (gsm.getStoryObjectiveText()) {`;

if (code.match(regexHUD)) {
   code = code.replace(regexHUD, replacement);
   fs.writeFileSync('src/scenes/HubScene.ts', code);
   console.log('HubScene updated!');
} else {
   console.log('Failed to match regexHUD');
}
