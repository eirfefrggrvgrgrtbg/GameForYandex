const fs = require('fs');

const path = 'src/panels/TrackBuilderPanel.ts';
let content = fs.readFileSync(path, 'utf8');

// 1) Remove the upfront 30 energy deduct that crashes TrackBuilder window visually
content = content.replace(/    \/\/ Deduct 30 energy upfront\s+const dayEnded = GameStateManager\.getInstance\(\)\.applyActionEffects\(30, \{\}\);\s+if \(dayEnded\) \{\s+this\.scene\.stop\(\);\s+return;\s+\}/, '');

// 2) Modify executeRelease to charge the 30 energy.
content = content.replace(/    if \(selectedFeat && selectedFeat\.fee > 0\) \{\n        gsm\.applyActionEffects\(0, \{ money: \-selectedFeat\.fee \}\);\n    \}/, 
`    let totalMoneySpent = selectedFeat && selectedFeat.fee > 0 ? -selectedFeat.fee : 0;
    const dayEnded = gsm.applyActionEffects(30, { money: totalMoneySpent });`
);

// 3) Stop the track release panel if the day ended when paying energy at the end.
content = content.replace(/    this\.scene\.launch\(\\'TrackReleasePanel\\', \{ track, dropViews, reviewDueDay \}\);\n  \}/m, 
`    if (dayEnded) {
       return;
    }
    this.scene.launch('TrackReleasePanel', { track, dropViews, reviewDueDay });
  }`);

fs.writeFileSync(path, content, 'utf8');
