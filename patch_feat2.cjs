const fs = require('fs');
let file = fs.readFileSync('src/panels/FeatPanel.ts', 'utf8');

const target = \// ── Step 4: pagination row (above options)
      const pagH        = Math.max(isMobile ? 22 : 28, Math.round(height * 0.038));
      const pagY        = optBlockTop - (isMobile ? 4 : 8) - Math.round(pagH / 2);

      // ── Step 5: cards area (from header to pagination)
      const startY      = switchY + (isMobile ? 28 : 50);
      const availableForCards = pagY - Math.round(pagH / 2) - (isMobile ? 6 : 10) - startY;
      const cardH       = Math.max(
        isMobile ? 54 : 64,
        Math.min(Math.round(height * 0.095), isMobile ? 76 : 92),
      );
      const cardSpacing = Math.max(isMobile ? 6 : 8, Math.round(height * 0.008));
      const pageSize = Math.max(2, Math.floor(availableForCards / (cardH + cardSpacing)));\;

const replace = \// ── Step 4: pagination & cards layout
      const pagH        = Math.max(isMobile ? 22 : 28, Math.round(height * 0.038));
      const startY      = switchY + (isMobile ? 32 : 50);
      
      const cardH       = Math.max(
        isMobile ? 54 : 64,
        Math.min(Math.round(height * 0.095), isMobile ? 76 : 92),
      );
      const cardSpacing = Math.max(isMobile ? 6 : 8, Math.round(height * 0.008));
      
      // Strict layout bounds to prevent any overlap
      const pagBottomEdge = optBlockTop - (isMobile ? 6 : 10);
      const pagTopEdge    = pagBottomEdge - pagH;
      const pagY          = pagTopEdge + Math.round(pagH / 2);
      
      const cardsBottomBlock = pagTopEdge - (isMobile ? 6 : 10);
      const availableForCards = Math.max(10, cardsBottomBlock - startY);
      
      const pageSize = Math.max(2, Math.floor((availableForCards + cardSpacing) / (cardH + cardSpacing)));\;

file = file.replace(target, replace);
fs.writeFileSync('src/panels/FeatPanel.ts', file);

