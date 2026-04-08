# Исправление краша при нажатии "Собрать трек"

## Проблема
Игра крашилась при нажатии на кнопку "СОБРАТЬ ТРЕК" в StudioPanel.

## Причины
1. **Не был импортирован TrackManager** - использовали `TrackManager.getInstance()` без импорта
2. **Переменные `cx` и `cw` были удалены** - но использовались в коде рекламной карточки

## Исправления

### 1. Добавлен импорт TrackManager
```typescript
import { TrackManager } from '../core/TrackManager';
```

### 2. Исправлена позиция рекламной карточки
**Было:**
```typescript
const adGearCard = UIFactory.createActionCard(
  this, cx, Math.min(height - 140, 330), cw, 76,  // cx и cw не определены!
```

**Стало:**
```typescript
const cardWidth = Math.min(width - 30, 680);
const cardX = width / 2;
const adGearCard = UIFactory.createActionCard(
  this, cardX, Math.min(height - 140, 330), cardWidth, 76,
```

## Результат
✅ Игра больше не крашится  
✅ Кнопка "СОБРАТЬ ТРЕК" работает  
✅ Рекламная карточка правильно позиционируется

## Измененный файл
`src/panels/StudioPanel.ts` - строки 1-4, 253-255
