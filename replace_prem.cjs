const fs = require('fs');
let file = fs.readFileSync('src/panels/PremiumShopPanel.ts', 'utf8');

const targetStr = \      SHOP_ITEMS.forEach((item) => {
        const owned = state.premiumUpgrades[item.key];
        const canBuy = !owned;

        const bg = this.add.graphics();
        bg.fillStyle(0x1a1525, 0.92);
        bg.fillRoundedRect(cardX, y, cardW, minCardH, 14);
        bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.7);
        bg.strokeRoundedRect(cardX, y, cardW, minCardH, 14);
        list.add(bg);

        const icon = this.add.text(cardX + 20, y + 18, item.icon, {
          fontSize: \\\\px\\\,
        }).setOrigin(0, 0);
        list.add(icon);

        const title = this.add.text(cardX + 74, y + 16, item.title, {
          fontFamily: '\\\
Helvetica
Neue\\\, Helvetica, sans-serif',
          fontSize: \\\\px\\\,
          color: '#ffffff',
          fontStyle: 'bold',
          wordWrap: { width: Math.max(120, textAreaW) }
        });
        list.add(title);

        const effectFontSize = isMobile
          ? Phaser.Math.Clamp(Math.round(minCardH * 0.082), 10, 12)
          : Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 16);

        const effectY = title.y + title.height + 6;
        const effect = this.add.text(cardX + 74, effectY, item.effect, {
          fontFamily: '\\\Helvetica
Neue\\\, Helvetica, sans-serif',
          fontSize: \\\\px\\\,
          color: '#a4b1c6',
          wordWrap: { width: Math.max(120, textAreaW) }
        });
        list.add(effect);

        const priceLabel = owned ? 'АКТИВНО (НАВСЕГДА)' : \\\\ руб.\\\;
        const price = this.add.text(cardX + 74, y + minCardH - 26, priceLabel, {
          fontFamily: 'monospace',
          fontSize: \\\\px\\\,
          color: owned ? '#66ffb0' : '#ffde8a',
        });
        list.add(price);

        const btnLabel = owned ? 'КУПЛЕНО' : 'КУПИТЬ';
        const btnColor = owned ? '#2a7f4f' : '#3a0ca3';
        const btnFontSize = isMobile
          ? Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 15)
          : Phaser.Math.Clamp(Math.round(minCardH * 0.12), 12, 18);
        const btnPad = isMobile ? { x: 10, y: 8 } : { x: 16, y: 10 };

        const btn = this.add.text(cardX + cardW - 14, y + minCardH / 2, btnLabel, {\;

const replaceStr = \      const btnReservedW = isMobile ? 85 : 120;
      const calcTextAreaW = cardW - 74 - btnReservedW - 10;

      SHOP_ITEMS.forEach((item) => {
        const owned = state.premiumUpgrades[item.key];
        const canBuy = !owned;

        const titleFontSize = Phaser.Math.Clamp(Math.round(minCardH * 0.14), 16, 24);
        const title = this.add.text(cardX + 74, y + 16, item.title, {
          fontFamily: '\\\Helvetica
Neue\\\, Helvetica, sans-serif',
          fontSize: \\\\px\\\,
          color: '#ffffff',
          fontStyle: 'bold',
          wordWrap: { width: Math.max(120, calcTextAreaW) }
        });
        list.add(title);

        const effectFontSize = isMobile
          ? Phaser.Math.Clamp(Math.round(minCardH * 0.082), 10, 12)
          : Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 16);

        const effectY = title.y + title.height + 6;
        const effect = this.add.text(cardX + 74, effectY, item.effect, {
          fontFamily: '\\\Helvetica
Neue\\\, Helvetica, sans-serif',
          fontSize: \\\\px\\\,
          color: '#a4b1c6',
          wordWrap: { width: Math.max(120, calcTextAreaW) }
        });
        list.add(effect);

        const priceLabel = owned ? 'АКТИВНО (НАВСЕГДА)' : \\\\ руб.\\\;
        const price = this.add.text(cardX + 74, effect.y + effect.height + 6, priceLabel, {
          fontFamily: 'monospace',
          fontSize: \\\\px\\\,
          color: owned ? '#66ffb0' : '#ffde8a',
        });
        list.add(price);

        const contentBottomY = price.y + price.height;
        const dynamicCardH = Math.max(minCardH, contentBottomY - y + 16);

        const bg = this.add.graphics();
        bg.fillStyle(0x1a1525, 0.92);
        bg.fillRoundedRect(cardX, y, cardW, dynamicCardH, 14);
        bg.lineStyle(2, owned ? 0x22aa66 : 0x9d4edd, 0.7);
        bg.strokeRoundedRect(cardX, y, cardW, dynamicCardH, 14);
        list.sendToBack(bg);

        const icon = this.add.text(cardX + 20, y + 18, item.icon, {
          fontSize: \\\\px\\\,
        }).setOrigin(0, 0);
        list.add(icon);

        const btnLabel = owned ? 'КУПЛЕНО' : 'КУПИТЬ';
        const btnColor = owned ? '#2a7f4f' : '#3a0ca3';
        const btnFontSize = isMobile
          ? Phaser.Math.Clamp(Math.round(minCardH * 0.1), 11, 15)
          : Phaser.Math.Clamp(Math.round(minCardH * 0.12), 12, 18);
        const btnPad = isMobile ? { x: 10, y: 8 } : { x: 16, y: 10 };

        const btn = this.add.text(cardX + cardW - 14, y + dynamicCardH / 2, btnLabel, {\;

file = file.replace(targetStr, replaceStr);
file = file.replace(/y \\+= minCardH \\+ gap;/g, 'y += dynamicCardH + gap;');
fs.writeFileSync('src/panels/PremiumShopPanel.ts', file);

