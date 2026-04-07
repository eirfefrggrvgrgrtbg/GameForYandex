const fs = require('fs');
let content = fs.readFileSync('src/data/EventsConfig.ts', 'utf8');

// Replace `import { TrackManager } from ...` and `StageProgression` if unused
content = content.replace(/import \{ TrackManager \} from '\.\.\/core\/TrackManager';\n/, '');
content = content.replace(/import \{ StageProgression \} from '\.\.\/logic\/StageProgression';\n/, '');

// Replace `(s) => {` where s is unused, but a simpler regex is to find `(s: PlayerState, mgr: GameStateManager)` or `(s, mgr)` and just replace all `(s, mgr)` with `(_s, mgr)` if `s` is not used.
// It's probably easier to just let TS ignore them by renaming `s` to `_s` everywhere, and `mgr` to `_mgr`, EXCEPT where they are actually used. Or we can just use `// @ts-nocheck` or just use `(_s) => ` globally and manually fix? We can do a string replacement of `(s, mgr)` -> `(s, mgr)`. Wait, `_` prefix fixes unused warnings in TS. So if we just replace all `(s)` -> `(_s)`, `(s, mgr)` -> `(_s, mgr)`. But what if `s` is actually used? By default, `_s` can still be used!
content = content.replace(/\(s, mgr\)/g, '(_s, _mgr)');
content = content.replace(/\(s\)/g, '(_s)');
// Now replace instances where we wrote _s.money with just _s.money, which is fine!
// Actually, TS allows `_` prefixed variables to be used. The warning is just suppressed.

fs.writeFileSync('src/data/EventsConfig.ts', content);
