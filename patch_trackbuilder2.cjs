const fs = require('fs');

let file = 'src/panels/TrackBuilderPanel.ts';
let c = fs.readFileSync(file, 'utf8');

c = c.replace(/private renderChoiceStep\(width: number, height: number, state: ReturnType<typeof GameStateManager\.prototype\.getState>\) {/,
`private renderChoiceStep(width: number, height: number, state: ReturnType<typeof GameStateManager.prototype.getState>) {
    const cw = Math.min(width - 20, 600);
    const cx = (width - cw) / 2;`);

c = c.replace(/private renderExtrasStep\(width: number, height: number, state: ReturnType<typeof GameStateManager\.prototype\.getState>\) {/,
`private renderExtrasStep(width: number, height: number, state: ReturnType<typeof GameStateManager.prototype.getState>) {
    const cw = Math.min(width - 20, 600);
    const cx = (width - cw) / 2;`);

fs.writeFileSync(file, c);
