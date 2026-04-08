export const STAGE1_CONTROL_DAYS = [10, 20, 30, 40] as const;
export const STAGE1_FINAL_EXAM_DAY = 50;

export function isStage1ControlDay(day: number): boolean {
  return STAGE1_CONTROL_DAYS.includes(day as (typeof STAGE1_CONTROL_DAYS)[number]);
}

export function getNextStage1ControlDay(day: number): number | null {
  for (const controlDay of STAGE1_CONTROL_DAYS) {
    if (day <= controlDay) {
      return controlDay;
    }
  }
  return null;
}

export function getDaysUntilNextStage1Control(day: number): number | null {
  const nextControl = getNextStage1ControlDay(day);
  if (nextControl === null) {
    return null;
  }
  return Math.max(0, nextControl - day);
}

export function getDaysUntilStage1Final(day: number): number {
  return Math.max(0, STAGE1_FINAL_EXAM_DAY - day);
}

export function shouldTriggerStage1FinalExam(nextDay: number): boolean {
  return nextDay >= STAGE1_FINAL_EXAM_DAY;
}
