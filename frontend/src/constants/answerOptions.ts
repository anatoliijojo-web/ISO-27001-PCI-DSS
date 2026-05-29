/**
 * The 5 answer options that exist in the backend DB after seed.py runs.
 * Codes must match exactly what backend expects in answer_option_code.
 * DO NOT add implemented_reviewed or implemented_documented — they are not in the DB.
 */

export interface AnswerOption {
  code: string
  label: string
  description: string
  score_value: number | null
}

export const ANSWER_OPTIONS: AnswerOption[] = [
  {
    code: 'implemented',
    label: 'Впроваджено',
    description: 'Контроль або захід повністю впроваджений, задокументований та функціонує.',
    score_value: 1.0,
  },
  {
    code: 'partially_implemented',
    label: 'Частково впроваджено',
    description: 'Є певні прогалини, обмеження або незавершені елементи впровадження.',
    score_value: 0.5,
  },
  {
    code: 'not_implemented',
    label: 'Не впроваджено',
    description: 'Контроль або захід відсутній або не функціонує в організації.',
    score_value: 0.0,
  },
  {
    code: 'needs_expert_review',
    label: 'Потребує перевірки експертом',
    description: 'Неможливо визначити стан контролю без додаткової технічної перевірки. Рахується як 0 до підтвердження.',
    score_value: 0.0,
  },
  {
    code: 'not_applicable',
    label: 'Не застосовується',
    description: 'Контроль або вимога не стосується цієї організації або середовища.',
    score_value: null,
  },
]

/**
 * Mapping from backend answer_option_id → code.
 * IDs are deterministic from seed.py (inserted in the order above: 1..5).
 */
export const ANSWER_ID_TO_CODE: Record<number, string> = {
  1: 'implemented',
  2: 'partially_implemented',
  3: 'not_implemented',
  4: 'not_applicable',
  5: 'needs_expert_review',
}

export function getAnswerOption(code: string): AnswerOption | undefined {
  return ANSWER_OPTIONS.find(o => o.code === code)
}

export function getAnswerCodeById(id: number): string | undefined {
  return ANSWER_ID_TO_CODE[id]
}
