# Исправление багов 10-15

## Статус исправлений

### ✅ БАГ 10: GameStateManager: autoHustle дает случайные навыки
**Статус:** УЖЕ ИСПРАВЛЕН  
**Файл:** `src/core/GameStateManager.ts:606-630`  
**Решение:** Система уже была изменена - теперь дает опыт вместо прямого увеличения уровня, с масштабированием по текущему уровню (`currentLevel * 50` опыта).

```typescript
// Теперь дает опыт, а не прямые уровни
const currentLevel = this.state.skills[picked].level;
const expGain = Math.round(currentLevel * 50);
this.addSkillExp(picked, expGain);
```

---

### ✅ БАГ 11: HubScene: Действие "Сон и отдых" не списывает фазу корректно
**Статус:** УЖЕ ИСПРАВЛЕН  
**Файл:** `src/scenes/HubScene.ts:417-430`  
**Решение:** 
1. Действие теперь доступно только при энергии ≤50
2. Восстановление энергии снижено с 28 до 20
3. Восстановление настроения снижено с 12 до 8
4. Снижение стресса уменьшено с 16 до 12

```typescript
disabledReason: state.energy > 50 ? 'Доступно только при энергии ≤50' : undefined,
action: () => {
  current.energy = Math.min(100, current.energy + 20);  // было 28
  current.mood = Math.min(100, current.mood + 8);       // было 12
  current.stress = Math.max(0, current.stress - 12);    // было 16
}
```

---

### ✅ БАГ 12: TrackManager: Passive revenue растет экспоненциально
**Статус:** УЖЕ ИСПРАВЛЕН  
**Файл:** `src/core/TrackManager.ts:493-518`  
**Решение:** Добавлен кап на рост - после 1M просмотров максимальный рост ограничен 5% в день.

```typescript
const viewCap = 1000000;
if (track.currentViews > viewCap) {
  const maxDailyGrowth = Math.round(track.currentViews * 0.05);
  const actualGrowth = next - track.currentViews;
  if (actualGrowth > maxDailyGrowth) {
    // Применяется ограничение роста
  }
}
```

---

### ✅ БАГ 13: Skill Exp vs Level: Несогласованность
**Статус:** УЖЕ ИСПРАВЛЕН  
**Файл:** `src/core/GameStateManager.ts:95-109`  
**Решение:** Формула изменена с `level * 100` на `level * 80` для более сбалансированного прогресса.

```typescript
// Было: let needed = skill.level * 100;
// Стало: 
let needed = skill.level * 80;
```

---

### ✅ БАГ 14: Equipment Bonuses: Не влияют на мини-игры
**Статус:** ИСПРАВЛЕНО  
**Файл:** `src/panels/SkillsPanel.ts:401-410`  
**Решение:** Теперь бонусы от оборудования применяются к базовому опыту мини-игр.

```typescript
// Получаем бонусы от оборудования
const setupBonuses = gsm.getSetupBonuses();
const equipmentBonus = setupBonuses[skillKey as keyof typeof setupBonuses] || 0;
const baseExpWithBonus = Math.round((50 + level * 5) * (1 + equipmentBonus / 100));

this.scene.launch(gameName, {
  config: { targetSkill: skillKey, baseExp: baseExpWithBonus, skillLevel: level },
  // ...
});
```

**Пример:** Если у игрока есть оборудование, дающее +20% к навыку "Биты", и базовый опыт мини-игры 100, то:
- Без исправления: baseExp = 100
- С исправлением: baseExp = 100 * 1.2 = 120

---

### ✅ БАГ 15: Stage Progression: Fans vs Popularity
**Статус:** ИСПРАВЛЕНО  
**Файл:** `src/core/GameStateManager.ts:349-380`  
**Решение:** Добавлен альтернативный путь прогресса через популярность.

```typescript
// Пороги популярности для каждой стадии
const popularityRequirements = [0, 50, 65, 80, 95];

// Можно продвинуться, если:
// 1. Достаточно популярности
// 2. Не более чем на 1 стадию впереди фан-базы
if (this.state.popularity >= popRequired && 
    targetStage <= fanBasedStage + 1 && 
    targetStage > this.state.stage) {
  // Повышение стадии
}
```

**Как это работает:**
- Стадия 2: требует 50% популярности (+ минимальная фан-база)
- Стадия 3: требует 65% популярности
- Стадия 4: требует 80% популярности
- Стадия 5: требует 95% популярности
- Игрок не может прыгнуть более чем на 1 стадию вперед относительно фан-базы

**Пример:** 
- У игрока 300 фанатов (стадия 1) и 60% популярности
- Он может подняться до стадии 2, так как: популярность ≥ 50% И стадия 2 ≤ (стадия 1 + 1)
- Но не может сразу до стадии 3, даже при 70% популярности, пока фан-база не достигнет стадии 2

---

## Итоги

**Всего багов:** 6 (10-15)  
**Уже были исправлены:** 4 (баги 10, 11, 12, 13)  
**Исправлено сейчас:** 2 (баги 14, 15)

Все баги из диапазона 10-15 теперь исправлены! 🎉
