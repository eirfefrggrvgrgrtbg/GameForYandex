const fs = require('fs');
const p = require('path').resolve('src/panels/TrackBuilderPanel.ts');
let content = fs.readFileSync(p, 'utf8');

const calcMethod =   private calculateSpentMoney(includeCurrent: boolean = false): number {
    let total = 0;
    const gsm = GameStateManager.getInstance();
    const stageLevel = gsm.getState().stage;
    const maxIndex = includeCurrent ? BUILD_STAGES.length : this.currentStageIndex;

    const keys = Object.keys(this.trackProgress) as (keyof typeof this.trackProgress)[];
    for (let i = 0; i < maxIndex; i++) {
        const stage = BUILD_STAGES[i];
        if (stage.id === 'feat') {
            const feat = gsm.getSelectedFeat();
            if (feat) {
                total += feat.fee + this.featDeal.extraFee;
            }
            continue;
        }
        const optIdx = this.trackProgress[stage.id as keyof typeof this.trackProgress];
        if (optIdx !== undefined && stage.options[optIdx]) {
            const cost = stage.options[optIdx].cost;
            total += this.getOptionCostForStage(cost, stageLevel);
        }
    }
    return total;
  }

  private calculateStageQuality;
if (!content.includes('calculateSpentMoney')) {
    content = content.replace('  private calculateStageQuality', calcMethod);
}

content = content.replace(
  'const bg = this.add.graphics();',
  'const currentSpent = this.calculateSpentMoney();\\n    const bg = this.add.graphics();'
);

content = content.replace(
  '} else if (gState.money < scaledCost) {',
  '} else if (gState.money - currentSpent < scaledCost) {'
);

const deductOld =     // Pay cost
    if (scaledCost > 0) {
      gState.money -= scaledCost;
      gsm.save();
    };
const deductNew =     // Pay cost (Delayed)
    // if (scaledCost > 0) {
    //   gState.money -= scaledCost;
    //   gsm.save();
    // };
content = content.replace(deductOld, deductNew);

const releaseOld = const totalMoneySpent = featCost > 0 ? -featCost : 0;;
const releaseNew = const trackCosts = this.calculateSpentMoney(true);
    const totalMoneySpent = trackCosts > 0 ? -trackCosts : 0;;
content = content.replace(releaseOld, releaseNew);

content = content.replace(
  if (gsm.getState().money < featCost) {,
  if (gsm.getState().money < this.calculateSpentMoney(true)) {
);

content = content.replace(
  Нужно $\ для оплаты фита "\" c выбранными условиями.,
  Не хватает средств для оплаты всех этапов трека и фита.
);

fs.writeFileSync(p, content);
console.log('TrackBuilder economy refactored!');
