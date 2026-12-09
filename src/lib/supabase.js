import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_ID') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function normalizeTrackId(trackId) {
  if (trackId === 'OGE_9') return 'OGE_9';
  if (trackId === 'EGE' || trackId === 'EGE_11' || trackId === 'EGE_10') return 'EGE';
  return null;
}

export const COURSE_TRACKS = {
  EGE: {
    id: 'EGE',
    short: '10–11 класс · ЕГЭ',
    title: 'ЕГЭ 2027 · 10–11 класс',
    subtitle: 'Единая системная подготовка на 85+ баллов: от базы общей химии и органики до сложных задач №32 и №34',
    exam: 'ЕГЭ',
    gradeLabel: '10–11 класс',
    maxScore: 100,
    callsPerWeek: '2 живых созвона в неделю',
    format: 'Мини-группа до 10 учеников + личный разбор с Викторией',
  },
  OGE_9: {
    id: 'OGE_9',
    short: '9 класс · ОГЭ',
    title: 'ОГЭ 2027 · 9 класс',
    subtitle: 'Уверенная «5» на экзамене: понятная база с нуля, неорганика, РИО и разбор практического эксперимента',
    exam: 'ОГЭ',
    gradeLabel: '9 класс',
    maxScore: 38,
    callsPerWeek: '2 живых созвона в неделю',
    format: 'Спокойная подготовка с нуля + практика всех заданий №1–23',
  },
};

export const EXAM_TASK_GROUPS = {
  EGE: [
    'Задания №1–5 · Общая химия',
    'Задания №6–9 · Неорганическая химия',
    'Задания №10–16 · Органическая химия',
    'Задания №17–25 · Реакции, гидролиз, электролиз',
    'Задания №26–28 · Расчётные задачи Части 1',
    'Задания №29–31 · Часть 2 (ОВР, РИО, неорганика)',
    'Задания №32–33 · Часть 2 (органика и вывод формул)',
    'Задание №34 · Расчётная задача повышенной сложности',
  ],
  OGE_9: [
    'Задания №1–5 · Атом, таблица Менделеева, связи',
    'Задания №6–11 · Простые вещества, оксиды, кислоты, соли',
    'Задания №12–16 · Признаки реакций и безопасность',
    'Задания №17–19 · Качественные реакции и расчёты',
    'Задания №20–21 · Часть 2 (ОВР и цепочки РИО)',
    'Задания №22–23 · Расчётная задача и эксперимент',
  ],
};

export function getTrackLabel(trackId) {
  const norm = normalizeTrackId(trackId);
  return (norm && COURSE_TRACKS[norm]?.short) || 'ЕГЭ · 10–11 класс';
}
