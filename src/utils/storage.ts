import { MatchRecord, Question } from '../types/game';

const CUSTOM_QUESTIONS_KEY = 'cb_anhngu_custom_questions_v1';
const DISABLED_IDS_KEY = 'cb_anhngu_disabled_ids_v1';
const MATCH_HISTORY_KEY = 'cb_anhngu_match_history_v1';

export function loadCustomQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(CUSTOM_QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // ignore quota errors
  }
}

export function loadDisabledIds(): string[] {
  try {
    const raw = localStorage.getItem(DISABLED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDisabledIds(ids: string[]): void {
  try {
    localStorage.setItem(DISABLED_IDS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadMatchHistory(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(MATCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMatchHistory(records: MatchRecord[]): void {
  try {
    localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify(records.slice(0, 20)));
  } catch {
    // ignore
  }
}
