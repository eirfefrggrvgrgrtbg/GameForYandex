const fs = require('fs');
const file = 'src/ui/ResponsiveScale.ts';
let content = fs.readFileSync(file, 'utf-8');

// Replace rigid min values with proportional minimums based on w or h, protecting against overlap on small screens.
content = content.replace(/static titleFs\(w: number\): number \{ return clamp\(Math\.round\(w \* 0\.05\), 16, 28\); \}/, "static titleFs(w: number): number { return clamp(Math.round(w * 0.05), Math.round(w * 0.04), 28); }");
content = content.replace(/static headerFs\(w: number\): number \{ return clamp\(Math\.round\(w \* 0\.042\), 14, 22\); \}/, "static headerFs(w: number): number { return clamp(Math.round(w * 0.042), Math.round(w * 0.035), 22); }");
content = content.replace(/static bodyFs\(w: number\): number \{ return clamp\(Math\.round\(w \* 0\.038\), 12, 17\); \}/, "static bodyFs(w: number): number { return clamp(Math.round(w * 0.038), Math.round(w * 0.03), 17); }");
content = content.replace(/static captionFs\(w: number\): number \{ return clamp\(Math\.round\(w \* 0\.032\), 10, 14\); \}/, "static captionFs(w: number): number { return clamp(Math.round(w * 0.032), Math.round(w * 0.025), 14); }");
content = content.replace(/static tinyFs\(w: number\): number \{ return clamp\(Math\.round\(w \* 0\.028\), 9, 12\); \}/, "static tinyFs(w: number): number { return Math.min(12, Math.round(w * 0.028)); }");
content = content.replace(/static buttonFs\(w: number\): number \{ return clamp\(Math\.round\(w \* 0\.04\), 13, 18\); \}/, "static buttonFs(w: number): number { return clamp(Math.round(w * 0.04), Math.round(w * 0.032), 18); }");

content = content.replace(/static cardH\(_w: number, h: number\): number \{\s*return clamp\(Math\.round\(h \* 0\.125\), 60, 110\);\s*\}/, "static cardH(_w: number, h: number): number {\n    return clamp(Math.round(h * 0.125), Math.round(h * 0.1), 110);\n  }");

content = content.replace(/static navH\(h: number\): number \{ return clamp\(Math\.round\(h \* 0\.09\), 56, 85\); \}/, "static navH(h: number): number { return clamp(Math.round(h * 0.09), Math.round(h * 0.06), 85); }");

content = content.replace(/return clamp\(Math\.round\(h \* \(isMobile \? 0\.18 : 0\.2\)\), 110, 200\);/, "return clamp(Math.round(h * (isMobile ? 0.18 : 0.2)), Math.round(h * 0.15), 200);");

content = content.replace(/static panelHeaderY\(h: number\): number \{ return clamp\(Math\.round\(h \* 0\.06\), 20, 50\); \}/, "static panelHeaderY(h: number): number { return Math.min(50, Math.round(h * 0.06)); }");
content = content.replace(/static closeBtnY\(h: number\): number \{ return h - clamp\(Math\.round\(h \* 0\.08\), 45, 80\); \}/, "static closeBtnY(h: number): number { return h - clamp(Math.round(h * 0.08), Math.round(h * 0.05), 80); }");
content = content.replace(/static minTouch\(\): number \{ return 44; \}/, "static minTouch(): number { return 10; }");

fs.writeFileSync(file, content);
console.log('RS min clamps parameterized successfully.');
