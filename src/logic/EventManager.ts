import { PlayerState } from '../core/PlayerState';
import { GameEvent, EventsConfig } from '../data/EventsConfig';

const EVENT_TRIGGER_CHANCE = 0.175; // 17.5% per day (about 2x fewer events)
const DEFAULT_COOLDOWN = 20;

export class EventManager {
  static rollDailyEvent(state: PlayerState): GameEvent | null {
    if (Math.random() > EVENT_TRIGGER_CHANCE) return null;

    // Filter eligible events
    const eligible = EventsConfig.filter(ev => {
      // Condition check
      if (ev.condition && !ev.condition(state)) return false;
      // Cooldown check
      const lastDay = state.eventCooldowns[ev.id] ?? -9999;
      const cooldown = ev.cooldownDays ?? DEFAULT_COOLDOWN;
      if (state.day - lastDay < cooldown) return false;
      return true;
    });

    if (eligible.length === 0) return null;

    // Weighted random pick
    const totalWeight = eligible.reduce((sum, ev) => sum + ev.probabilityWeight, 0);
    let roll = Math.random() * totalWeight;
    for (const ev of eligible) {
      roll -= ev.probabilityWeight;
      if (roll <= 0) return ev;
    }
    return eligible[eligible.length - 1];
  }

  static getEventById(id: string): GameEvent | null {
    return EventsConfig.find(e => e.id === id) ?? null;
  }
}
