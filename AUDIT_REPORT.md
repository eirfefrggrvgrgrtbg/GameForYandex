# 🔍 ПОЛНЫЙ АУДИТ ИГРЫ — БАГИ И ЛОГИЧЕСКИЕ КОНФЛИКТЫ

**Дата:** 2026-04-08  
**Статус:** Критические и средние проблемы обнаружены

---

## 🚨 КРИТИЧЕСКИЕ БАГИ

### 1. **TrackBuilderPanel: Потеря данных при возврате из FeatPanel**
**Файл:** `src/panels/TrackBuilderPanel.ts:126-129`  
**Проблема:** При возврате из FeatPanel через `handleSceneResume()` проверяется только этап "feat", но не восстанавливается весь прогресс сборки трека.

```typescript
private handleSceneResume() {
  this.lastInteractionTime = this.time.now;
  // Проверяется только feat, но trackProgress может быть потерян!
  const currentStage = BUILD_STAGES[this.currentStageIndex];
  if (currentStage.id === 'feat') {
    const feat = GameStateManager.getInstance().getSelectedFeat();
    if (feat) {
      this.trackProgress.feat = 1;
      this.advanceToNextStage();
    }
  }
}
```

**Последствия:** Если пользователь прошел 3 этапа, выбрал "открыть каталог фитов", а потом вернулся — весь прогресс (бит, текст, вокал) будет потерян, т.к. `init()` вызывается при первом запуске и сбрасывает `trackProgress`.

**Решение:** Сохранять `trackProgress` в GameStateManager или не вызывать `init()` при resume.

---

### 2. **GameStateManager: Двойное списание энергии**
**Файл:** `src/core/GameStateManager.ts:289-309`  
**Проблема:** Метод `applyActionEffects()` списывает энергию и вызывает `advancePhase()`, который может вызвать `onDayEnd()`. Но некоторые панели (например, WorkPanel) вызывают `applyActionEffects()` после собственной анимации, что может привести к рассинхронизации.

```typescript
public applyActionEffects(energyCost: number, stateMods: Partial<PlayerState>): boolean {
  this.state.energy = Math.max(0, this.state.energy - energyCost);
  // ... применение модификаторов ...
  
  if (this.state.energy <= 0) {
    this.state.dayEndPending = true;
    this.state.dayEndReason = 'energy';
    this.save();
    this.onDayEnd(); // ⚠️ Вызывается сразу
    return true;
  }

  return this.advancePhase(); // ⚠️ Может вызвать onDayEnd() второй раз
}
```

**Последствия:** Если энергия = 5, а действие стоит 25, то энергия станет 0, вызовется `onDayEnd()`, но потом `advancePhase()` тоже может сработать.

**Решение:** Добавить проверку `if (this.state.energy <= 0)` перед `advancePhase()`.

---

### 3. **WorkPanel: Смена может выполниться дважды**
**Файл:** `src/panels/WorkPanel.ts:266-315`  
**Проблема:** Флаг `shiftInProgress` устанавливается в `true`, но если пользователь быстро кликнет дважды до того, как флаг установится, смена может запуститься дважды.

```typescript
private doJob(job: JobDef) {
  if (this.shiftInProgress) {
    return; // ⚠️ Проверка есть, но она не атомарная
  }

  const mgr = GameStateManager.getInstance();
  const state = mgr.getState();
  const tuned = this.getJobOutcome(job, state.stage);

  if (state.energy < tuned.energy) {
    // ... toast ...
    return;
  }

  this.shiftInProgress = true; // ⚠️ Устанавливается ПОСЛЕ проверок
  this.playShiftSequence(job, tuned, () => {
    const dayEnded = mgr.applyActionEffects(tuned.energy, {
      money: tuned.money,
      mood: tuned.mood,
      stress: tuned.stress
    });
    // ...
  });
}
```

**Последствия:** Двойной клик → двойное списание энергии и денег.

**Решение:** Установить `shiftInProgress = true` сразу после проверки `if (this.shiftInProgress)`.

---

### 4. **HubScene: Бесконечный цикл уведомлений**
**Файл:** `src/scenes/HubScene.ts:105-136`  
**Проблема:** При `resume` и `wake` вызываются одни и те же проверки: `checkForPendingEvent()`, `checkForAdminMessage()`, `showPremiumNotifications()`, `checkForTrackReviews()`. Если какая-то из них запускает новую сцену, которая потом делает `resume('HubScene')`, цикл может повториться.

```typescript
this.events.on('resume', () => {
  this.updateAll();
  const hasPendingEvent = this.checkForPendingEvent();
  if (!hasPendingEvent) {
    const hasAdminMessage = this.checkForAdminMessage();
    if (!hasAdminMessage) {
      this.showPremiumNotifications(); // ⚠️ Может показать 4 уведомления
      this.checkForTrackReviews(); // ⚠️ Может запустить TrackReviewPanel
    }
  }
});
```

**Последствия:** Если у игрока 4 премиум-уведомления и 2 трека на ревью, при каждом resume будут показываться все уведомления заново.

**Решение:** Добавить флаг `notificationsShown` для текущей сессии.

---

## ⚠️ ЛОГИЧЕСКИЕ КОНФЛИКТЫ

### 5. **TrackManager: Viral Hit может сработать дважды**
**Файл:** `src/core/TrackManager.ts:379-394`  
**Проблема:** Вирусный хит рассчитывается в `resolveReview()`, но если трек получает рекламный буст через `applyReleaseAdBoost()`, виральность не пересчитывается.

```typescript
const viralChanceBase = VIRAL_CHANCE[grade] ?? 0;
const viralChance = Phaser.Math.Clamp(viralChanceBase + criticScore * 0.003, 0, 0.95);
const viralHit = Math.random() < viralChance; // ⚠️ Рассчитывается один раз

// Но потом:
const viralMultiplier = viralHit
  ? 1.6 + Math.max(1, Math.min(5, ctx.stage)) * 0.18 + Math.random() * 0.4
  : 1;
```

**Последствия:** Если трек не стал вирусным, но игрок купил рекламный буст, виральность не пересчитывается. Это правильно, но непонятно игроку.

**Решение:** Добавить в описание рекламного буста: "Не влияет на виральность, только на просмотры".

---

### 6. **GameStateManager: Долг за жильё может стать отрицательным**
**Файл:** `src/core/GameStateManager.ts:582-600`  
**Проблема:** В `settleLivingDebtIfPossible()` есть проверка `if (this.state.livingCostDebt <= 0)`, но в `applyWeeklyLivingCost()` долг может быть отрицательным из-за багов округления.

```typescript
private applyWeeklyLivingCost() {
  const due = this.getWeeklyLivingCost();
  if (due <= 0) {
    return;
  }

  if (this.state.money >= due) {
    this.state.money -= due;
    this.logEvent(`Еженедельные расходы оплачены: -$${due}.`);
    return;
  }

  const paidNow = Math.max(0, this.state.money); // ⚠️ Если money < 0, paidNow = 0
  const unpaid = due - paidNow; // ⚠️ unpaid может быть больше due
  this.state.money = 0;
  this.state.livingCostDebt += unpaid; // ⚠️ Долг растет
}
```

**Последствия:** Если `money` каким-то образом стал отрицательным (баг в другом месте), долг будет больше, чем должен быть.

**Решение:** Добавить `this.state.money = Math.max(0, this.state.money)` в начале метода.

---

### 7. **TrackBuilderPanel: Цена фита не проверяется при выборе**
**Файл:** `src/panels/TrackBuilderPanel.ts:656-680` (старая версия)  
**Проблема:** В новой версии TrackBuilderPanel при выборе опции "Пригласить артиста" не проверяется, хватит ли денег на оплату фита. Проверка есть только в `promptForRelease()`.

```typescript
private promptForRelease() {
  const feat = GameStateManager.getInstance().getSelectedFeat();
  const featCost = feat ? feat.fee : 0;

  if (GameStateManager.getInstance().getState().money < featCost) {
    UIFactory.createFeedbackToast(this, this.cameras.main.width / 2, 50, 'ОШИБКА', `Не хватает $${featCost} для оплаты фита!`, true);
    return;
  }
  // ...
}
```

**Последствия:** Игрок может пройти все этапы, выбрать дорогого артиста, а потом узнать, что денег не хватает. Придется начинать заново.

**Решение:** Проверять баланс при открытии FeatPanel или показывать предупреждение.

---

### 8. **EndOfDayPanel: Контрольная проверяется дважды**
**Файл:** `src/panels/EndOfDayPanel.ts:36-52, 67-85`  
**Проблема:** Контрольная проверяется в `create()` для отображения, а потом снова в `nextBtn.on('pointerdown')` для применения эффектов. Если между этими вызовами состояние изменится, результаты могут не совпасть.

```typescript
create() {
  // ...
  let testFailed = false;
  const isControlDay = state.stage === 1 && isStage1ControlDay(state.day);
  if (isControlDay) {
    if (state.studyReadiness >= 50) {
      info += `ШКОЛА: Контрольная сдана!\n`;
    } else {
      testFailed = true; // ⚠️ Сохраняется в локальную переменную
      info += `ШКОЛА: Ты ПРОВАЛИЛ контрольную!\n`;
    }
  }
  // ...
  nextBtn.on('pointerdown', () => {
    if (isControlDay) {
      const mgr = GameStateManager.getInstance();
      const liveState = mgr.getState(); // ⚠️ Состояние может измениться
      if (testFailed) { // ⚠️ Используется старое значение
        // ...
      }
    }
  });
}
```

**Последствия:** Если между `create()` и кликом на кнопку состояние изменится (например, через dev tools), результат контрольной может быть неправильным.

**Решение:** Проверять `studyReadiness` в момент клика, а не в `create()`.

---

## 🐛 СКРЫТЫЕ НЕДОРАБОТКИ

### 9. **TrackManager: Клип можно снять только один раз**
**Файл:** `src/core/TrackManager.ts:538-591`  
**Проблема:** Метод `shootClip()` проверяет `track.hasShotClip`, но не позволяет снять второй клип (например, ремейк или альтернативную версию).

```typescript
shootClip(trackId: string, type: 'home' | 'decent' | 'pro', ...): { success: boolean; ... } {
  const track = this.tracks.find(t => t.id === trackId);
  if (!track) return { success: false, ... };
  if (track.hasShotClip) return { success: false, message: 'На этот трек уже снят клип.' }; // ⚠️
  // ...
}
```

**Последствия:** Игрок не может улучшить клип или снять новый после апгрейда навыков.

**Решение:** Разрешить снимать несколько клипов, но с уменьшающейся эффективностью.

---

### 10. **GameStateManager: autoHustle дает случайные навыки**
**Файл:** `src/core/GameStateManager.ts:602-623`  
**Проблема:** Премиум-апгрейд "autoHustle" дает +1 к 3 случайным навыкам каждый день. Это может быть несбалансированно, т.к. игрок может получить +1 к schoolStudy, который бесполезен после выпуска.

```typescript
private applyAutoHustleBonus(): string[] {
  const skillPool: (keyof PlayerState['skills'])[] = [
    'text', 'flow', 'beatmaking', 'mixing', 'visual', 'promotion', 'performance',
  ]; // ⚠️ schoolStudy не включен, но может быть добавлен

  const selected: (keyof PlayerState['skills'])[] = [];
  const bag = [...skillPool];
  while (selected.length < 3 && bag.length > 0) {
    const idx = Math.floor(Math.random() * bag.length);
    const picked = bag.splice(idx, 1)[0];
    selected.push(picked);
    this.state.skills[picked].level += 1; // ⚠️ Прямое увеличение уровня, минуя exp
  }
  // ...
}
```

**Последствия:** Игрок может получить +1 к ненужным навыкам. Также уровень увеличивается напрямую, минуя систему опыта.

**Решение:** Давать опыт вместо уровней, или позволить игроку выбирать навыки.

---

### 11. **HubScene: Действие "Сон и отдых" не списывает фазу корректно**
**Файл:** `src/scenes/HubScene.ts:411-425`  
**Проблема:** Действие "Сон и отдых" восстанавливает энергию и настроение, но не списывает энергию за действие. Это делает его бесплатным способом пропустить фазу.

```typescript
cards.push({
  title: 'Сон и отдых', sub: 'Пропустить текущую фазу и восстановиться', icon: '🛌',
  allowedPhases: ['Morning', 'Day', 'Evening'],
  action: () => {
    const current = gsm.getState();
    current.energy = Math.min(100, current.energy + 28); // ⚠️ Восстанавливает энергию
    current.mood = Math.min(100, current.mood + 12);
    current.stress = Math.max(0, current.stress - 16);
    gsm.save();
    this.messageText.setText('😴 Ты отдохнул и перешёл к следующей фазе.');
    const dayEnded = gsm.advancePhase(); // ⚠️ Не списывает энергию
    if (!dayEnded) {
      this.updateAll();
    }
  },
});
```

**Последствия:** Игрок может спамить "Сон и отдых" и восстанавливать энергию без затрат.

**Решение:** Либо убрать восстановление энергии, либо сделать действие доступным только при низкой энергии.

---

### 12. **TrackManager: Passive revenue растет экспоненциально**
**Файл:** `src/core/TrackManager.ts:299-311, 493-511`  
**Проблема:** Пассивный доход от треков растет каждый день через `growReviewedTrackViews()`, но рост экспоненциальный. Это может привести к огромным суммам на поздних стадиях.

```typescript
private growReviewedTrackViews(track: ReleasedTrack, stage: number, musicloudPro: boolean): number {
  if (!track.result) {
    return track.currentViews;
  }

  const stageLevel = Math.max(1, Math.min(5, stage));
  const stageGrowth = [0, 0.004, 0.0065, 0.0125, 0.019, 0.029][stageLevel];
  const criticGrowth = Math.max(0, track.result.criticScore - 25) * 0.00045;
  const adGrowth = track.adBoosted ? 0.003 : 0;
  const noise = 0.995 + Math.random() * 0.02;
  const growthRate = 1 + stageGrowth + criticGrowth + adGrowth; // ⚠️ Экспоненциальный рост
  const next = Math.round(track.currentViews * growthRate * noise);
  // ...
}
```

**Последствия:** Через 100 дней просмотры могут достичь миллиардов, а доход — миллионов.

**Решение:** Добавить cap на рост или сделать рост логарифмическим.

---

## 🔧 НЕСОСТЫКОВКИ МЕЖДУ СИСТЕМАМИ

### 13. **Skill Exp vs Level: Несогласованность**
**Файл:** `src/core/GameStateManager.ts:95-108`  
**Проблема:** Система опыта требует `level * 100` exp для повышения уровня, но некоторые действия дают фиксированный exp (например, 20), что делает прогресс очень медленным на высоких уровнях.

```typescript
public addSkillExp(skillKey: keyof PlayerState['skills'], amount: number) {
  if (!this.state) return;
  const skill = this.state.skills[skillKey];
  skill.exp += amount;
  
  let needed = skill.level * 100; // ⚠️ На уровне 10 нужно 1000 exp
  while (skill.exp >= needed) {
    skill.exp -= needed;
    skill.level += 1;
    needed = skill.level * 100;
  }
  this.save();
}
```

**Последствия:** На уровне 1 нужно 100 exp (5 действий по 20 exp), на уровне 10 — 1000 exp (50 действий). Прогресс замедляется в 10 раз.

**Решение:** Изменить формулу на `level * 80` или давать больше exp на высоких уровнях.

---

### 14. **Equipment Bonuses: Не влияют на мини-игры**
**Файл:** `src/core/GameStateManager.ts:494-522`  
**Проблема:** Бонусы от оборудования (`setupBonuses`) используются только в TrackManager, но не влияют на результаты мини-игр в SkillsPanel.

**Последствия:** Игрок покупает дорогое оборудование, но не видит эффекта в мини-играх.

**Решение:** Передавать `setupBonuses` в мини-игры и увеличивать базовый exp.

---

### 15. **Stage Progression: Fans vs Popularity**
**Файл:** `src/core/GameStateManager.ts:333-346`  
**Проблема:** Прогресс по стадиям зависит только от `fans`, но `popularity` не влияет на переход. Это делает `popularity` бесполезным параметром.

```typescript
public addFans(amount: number) {
  const oldFans = this.state.fans;
  this.state.fans = Math.max(0, this.state.fans + amount);
  
  const stageUp = StageProgression.checkStageUp(oldFans, this.state.fans); // ⚠️ Только fans
  if (stageUp && (this.state.stage > 1 || stageUp.level <= 1)) {
    this.state.stage = stageUp.level;
    this.checkMonetizationUnlock();
    this.onStageUp(stageUp);
  }
  
  this.save();
}
```

**Последствия:** Игрок может иметь 100% популярности, но застрять на стадии 2 из-за нехватки фанатов.

**Решение:** Добавить альтернативный путь прогресса через популярность.

---

## 📊 ИТОГИ

**Всего найдено проблем:** 15  
**Критические:** 4  
**Логические конфликты:** 4  
**Скрытые недоработки:** 4  
**Несостыковки:** 3

**Приоритет исправления:**
1. Критические баги (1-4) — могут сломать игровой процесс
2. Логические конфликты (5-8) — влияют на баланс и UX
3. Несостыковки (13-15) — делают некоторые механики бесполезными
4. Скрытые недоработки (9-12) — ограничивают возможности игрока

**Рекомендации:**
- Добавить unit-тесты для критических систем (GameStateManager, TrackManager)
- Провести playtesting с фокусом на edge cases
- Добавить debug-панель для проверки состояния игры
- Документировать все формулы баланса
