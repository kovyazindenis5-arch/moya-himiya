// Official Mock Exam Variants (ОГЭ 9 класс · СтатГрад & ЕГЭ 10–11 класс)
// Includes exact Part 1 answer keys, FIPI scoring weights, PDF links, and Part 2 criteria for Victoria.

// Tasks where order of digits does NOT matter (FIPI rules)
const OGE_UNORDERED = new Set([1, 5, 6, 7, 8, 11, 13, 14, 16]);
const OGE_TWO_POINT = new Set([4, 9, 10, 12, 17]);

const EGE_UNORDERED = new Set([1, 3, 4, 11, 12, 13, 16, 17, 18]);
const EGE_TWO_POINT = new Set([7, 8, 14, 15, 22, 24]);

// Official primary-to-test conversion table for EGE Chemistry (56 primary -> 100 test)
const EGE_PRIMARY_TO_TEST = [
  0, 4, 7, 10, 14, 17, 20, 23, 27, 30, 33, 36, 38, 39, 40, 42, 43, 44, 46, 47,
  48, 49, 51, 52, 53, 55, 56, 57, 58, 60, 61, 62, 64, 65, 66, 68, 69, 70, 71,
  73, 74, 75, 77, 78, 79, 80, 82, 84, 86, 88, 90, 91, 93, 95, 97, 99, 100,
];

export function convertEgePrimaryToTest(primary) {
  const idx = Math.max(0, Math.min(56, Math.round(Number(primary) || 0)));
  return EGE_PRIMARY_TO_TEST[idx];
}

function buildPart1Items(keysObj, track) {
  const twoPt = track === 'OGE_9' ? OGE_TWO_POINT : EGE_TWO_POINT;
  const unordered = track === 'OGE_9' ? OGE_UNORDERED : EGE_UNORDERED;
  return Object.entries(keysObj)
    .map(([numStr, answer]) => {
      const num = Number(numStr);
      return {
        num,
        answer: String(answer),
        maxPoints: twoPt.has(num) ? 2 : 1,
        unordered: unordered.has(num),
      };
    })
    .sort((a, b) => a.num - b.num);
}

export const MOCK_VARIANTS = [
  // ======================== ОГЭ 9 КЛАСС ========================
  {
    id: 'oge-v1',
    tracks: ['OGE_9'],
    title: 'ОГЭ · Вариант №1 (СтатГрад)',
    subtitle: 'Полный вариант: 19 заданий Части 1 + 4 задания Части 2 (№20–23)',
    durationMinutes: 180,
    maxPrimary: 38,
    maxScore: 38,
    pdfUrl: '/mocks/oge-statgrad-v1-2.pdf',
    criteriaPdfUrl: '/mocks/oge-statgrad-kriterii-v1-2.pdf',
    part1: buildPart1Items(
      {
        1: '13', 2: '22', 3: '231', 4: '312', 5: '34', 6: '24', 7: '34',
        8: '23', 9: '324', 10: '421', 11: '35', 12: '342', 13: '34', 14: '63',
        15: '112', 16: '14', 17: '143', 18: '38.2', 19: '1.68',
      },
      'OGE_9'
    ),
    part2Tasks: [
      {
        num: 20,
        title: 'Задание №20 · ОВР (электронный баланс)',
        prompt: 'Используя метод электронного баланса, расставьте коэффициенты в уравнении: KClO₃ + KI + HCl → I₂ + KCl + H₂O. Укажите окислитель и восстановитель.',
        maxPoints: 3,
        criteria: 'Баланс: Cl⁺⁵ + 6e⁻ → Cl⁻ (1); 2I⁻ − 2e⁻ → I₂⁰ (3). Уравнение: KClO₃ + 6KI + 6HCl = 3I₂ + 7KCl + 3H₂O. Окислитель — KClO₃ (за счёт Cl⁺⁵), восстановитель — KI (за счёт I⁻).',
      },
      {
        num: 21,
        title: 'Задание №21 · Цепочка превращений и РИО',
        prompt: 'Осуществите превращения: PCl₅ → X → K₃PO₄ → Ca₃(PO₄)₂. Для третьего превращения составьте сокращённое ионное уравнение.',
        maxPoints: 4,
        criteria: '1) PCl₅ + 4H₂O = H₃PO₄ + 5HCl (X = H₃PO₄); 2) H₃PO₄ + 3KOH = K₃PO₄ + 3H₂O; 3) 2K₃PO₄ + 3CaCl₂ = Ca₃(PO₄)₂↓ + 6KCl. СИУ: 3Ca²⁺ + 2PO₄³⁻ = Ca₃(PO₄)₂↓.',
      },
      {
        num: 22,
        title: 'Задание №22 · Расчётная задача',
        prompt: 'Через 200 г раствора гидроксида калия пропустили 2,8 л (н.у.) сероводорода до образования средней соли. Вычислите массовую долю KOH в исходном растворе.',
        maxPoints: 3,
        criteria: 'H₂S + 2KOH = K₂S + 2H₂O. n(H₂S) = 2,8 / 22,4 = 0,125 моль; n(KOH) = 0,25 моль; m(KOH) = 0,25 × 56 = 14 г; ω(KOH) = 14 / 200 = 0,07 (7%).',
      },
      {
        num: 23,
        title: 'Задание №23 · Качественные реакции (2 склянки)',
        prompt: 'Определите содержимое двух склянок с растворами Na₃PO₄ и MgCl₂, используя предложенный набор реактивов (Ba(NO₃)₂, KOH и др.). Запишите уравнения реакций и признаки.',
        maxPoints: 4,
        criteria: 'Для Na₃PO₄: 2Na₃PO₄ + 3Ba(NO₃)₂ = Ba₃(PO₄)₂↓ (белый осадок) + 6NaNO₃ (или с AgNO₃ жёлтый осадок Ag₃PO₄↓). Для MgCl₂: MgCl₂ + 2KOH = Mg(OH)₂↓ (белый осадок) + 2KCl.',
      },
    ],
  },
  {
    id: 'oge-v2',
    tracks: ['OGE_9'],
    title: 'ОГЭ · Вариант №2 (СтатГрад)',
    subtitle: 'Полный вариант: 19 заданий Части 1 + 4 задания Части 2 (№20–23)',
    durationMinutes: 180,
    maxPrimary: 38,
    maxScore: 38,
    pdfUrl: '/mocks/oge-statgrad-v1-2.pdf',
    criteriaPdfUrl: '/mocks/oge-statgrad-kriterii-v1-2.pdf',
    part1: buildPart1Items(
      {
        1: '15', 2: '75', 3: '312', 4: '241', 5: '25', 6: '25', 7: '42',
        8: '13', 9: '534', 10: '423', 11: '25', 12: '312', 13: '15', 14: '64',
        15: '122', 16: '13', 17: '112', 18: '24.7', 19: '300',
      },
      'OGE_9'
    ),
    part2Tasks: [
      {
        num: 20,
        title: 'Задание №20 · ОВР (электронный баланс)',
        prompt: 'Методом электронного баланса расставьте коэффициенты: H₂S + KMnO₄ + H₂SO₄ → S + K₂SO₄ + MnSO₄ + H₂O. Укажите окислитель и восстановитель.',
        maxPoints: 3,
        criteria: 'Баланс: S⁻² − 2e⁻ → S⁰ (5); Mn⁺⁷ + 5e⁻ → Mn⁺² (2). Уравнение: 5H₂S + 2KMnO₄ + 3H₂SO₄ = 5S↓ + K₂SO₄ + 2MnSO₄ + 8H₂O. Окислитель — KMnO₄ (Mn⁺⁷), восстановитель — H₂S (S⁻²).',
      },
      {
        num: 21,
        title: 'Задание №21 · Цепочка превращений и РИО',
        prompt: 'Осуществите превращения: SiH₄ → X → Na₂SiO₃ → H₂SiO₃. Для третьего превращения запишите сокращённое ионное уравнение.',
        maxPoints: 4,
        criteria: '1) SiH₄ + 2O₂ = SiO₂ + 2H₂O (X = SiO₂); 2) SiO₂ + 2NaOH = Na₂SiO₃ + H₂O; 3) Na₂SiO₃ + 2HCl = H₂SiO₃↓ + 2NaCl. СИУ: 2H⁺ + SiO₃²⁻ = H₂SiO₃↓.',
      },
      {
        num: 22,
        title: 'Задание №22 · Расчётная задача',
        prompt: 'К 292 г 10%-ного раствора соляной кислоты добавили избыток сульфида магния. Вычислите объём выделившегося газа (н.у.).',
        maxPoints: 3,
        criteria: 'MgS + 2HCl = MgCl₂ + H₂S↑. m(HCl) = 29,2 г; n(HCl) = 29,2 / 36,5 = 0,8 моль; n(H₂S) = 0,4 моль; V(H₂S) = 0,4 × 22,4 = 8,96 л.',
      },
      {
        num: 23,
        title: 'Задание №23 · Качественные реакции (2 склянки)',
        prompt: 'Определите содержимое склянок с растворами (NH₄)₂SO₄ и K₃PO₄ с помощью доступных реактивов (NaOH, AgNO₃, BaCl₂ и др.). Запишите уравнения и признаки.',
        maxPoints: 4,
        criteria: 'Для (NH₄)₂SO₄: (NH₄)₂SO₄ + 2NaOH = Na₂SO₄ + 2NH₃↑ (резкий запах) + 2H₂O. Для K₃PO₄: K₃PO₄ + 3AgNO₃ = Ag₃PO₄↓ (жёлтый осадок) + 3KNO₃.',
      },
    ],
  },
  {
    id: 'oge-v3',
    tracks: ['OGE_9'],
    title: 'ОГЭ · Вариант №3 (СтатГрад)',
    subtitle: 'Полный вариант: 19 заданий Части 1 + 4 задания Части 2 (№20–23)',
    durationMinutes: 180,
    maxPrimary: 38,
    maxScore: 38,
    pdfUrl: '/mocks/oge-statgrad-v3-4.pdf',
    criteriaPdfUrl: '/mocks/oge-statgrad-kriterii-v3-4.pdf',
    part1: buildPart1Items(
      {
        1: '13', 2: '75', 3: '231', 4: '241', 5: '34', 6: '25', 7: '34',
        8: '13', 9: '324', 10: '423', 11: '35', 12: '312', 13: '34', 14: '64',
        15: '112', 16: '13', 17: '143', 18: '24.7', 19: '300',
      },
      'OGE_9'
    ),
    part2Tasks: [
      {
        num: 20,
        title: 'Задание №20 · ОВР (электронный баланс)',
        prompt: 'Расставьте коэффициенты методом электронного баланса: KClO₃ + KI + HCl → I₂ + KCl + H₂O. Укажите окислитель и восстановитель.',
        maxPoints: 3,
        criteria: 'KClO₃ + 6KI + 6HCl = 3I₂ + 7KCl + 3H₂O. Окислитель — KClO₃ (Cl⁺⁵), восстановитель — KI (I⁻).',
      },
      {
        num: 21,
        title: 'Задание №21 · Цепочка превращений и РИО',
        prompt: 'Осуществите превращения: SiH₄ → X → Na₂SiO₃ → H₂SiO₃. Запишите СИУ для третьего превращения.',
        maxPoints: 4,
        criteria: 'X = SiO₂. 1) SiH₄ + 2O₂ = SiO₂ + 2H₂O; 2) SiO₂ + 2NaOH = Na₂SiO₃ + H₂O; 3) Na₂SiO₃ + 2HCl = H₂SiO₃↓ + 2NaCl; СИУ: 2H⁺ + SiO₃²⁻ = H₂SiO₃↓.',
      },
      {
        num: 22,
        title: 'Задание №22 · Расчётная задача',
        prompt: 'Через 200 г раствора KOH пропустили 2,8 л (н.у.) H₂S до образования средней соли. Найдите ω(KOH) в исходном растворе.',
        maxPoints: 3,
        criteria: 'n(H₂S) = 0,125 моль; n(KOH) = 0,25 моль; m(KOH) = 14 г; ω(KOH) = 7%.',
      },
      {
        num: 23,
        title: 'Задание №23 · Качественные реакции (2 склянки)',
        prompt: 'Распознайте растворы (NH₄)₂SO₄ и K₃PO₄ с помощью реактивов из набора. Укажите уравнения и наблюдаемые признаки.',
        maxPoints: 4,
        criteria: '(NH₄)₂SO₄ + 2NaOH → 2NH₃↑ (газ с резким запахом); K₃PO₄ + 3AgNO₃ → Ag₃PO₄↓ (жёлтый осадок).',
      },
    ],
  },
  {
    id: 'oge-v4',
    tracks: ['OGE_9'],
    title: 'ОГЭ · Вариант №4 (СтатГрад)',
    subtitle: 'Полный вариант: 19 заданий Части 1 + 4 задания Части 2 (№20–23)',
    durationMinutes: 180,
    maxPrimary: 38,
    maxScore: 38,
    pdfUrl: '/mocks/oge-statgrad-v3-4.pdf',
    criteriaPdfUrl: '/mocks/oge-statgrad-kriterii-v3-4.pdf',
    part1: buildPart1Items(
      {
        1: '15', 2: '22', 3: '312', 4: '312', 5: '25', 6: '24', 7: '42',
        8: '23', 9: '534', 10: '421', 11: '25', 12: '342', 13: '15', 14: '63',
        15: '122', 16: '14', 17: '112', 18: '38.2', 19: '1.68',
      },
      'OGE_9'
    ),
    part2Tasks: [
      {
        num: 20,
        title: 'Задание №20 · ОВР (электронный баланс)',
        prompt: 'Расставьте коэффициенты методом электронного баланса: H₂S + KMnO₄ + H₂SO₄ → S + K₂SO₄ + MnSO₄ + H₂O.',
        maxPoints: 3,
        criteria: '5H₂S + 2KMnO₄ + 3H₂SO₄ = 5S↓ + K₂SO₄ + 2MnSO₄ + 8H₂O. Окислитель — KMnO₄ (Mn⁺⁷), восстановитель — H₂S (S⁻²).',
      },
      {
        num: 21,
        title: 'Задание №21 · Цепочка превращений и РИО',
        prompt: 'Осуществите превращения: PCl₅ → X → K₃PO₄ → Ca₃(PO₄)₂. Запишите СИУ для третьего превращения.',
        maxPoints: 4,
        criteria: 'X = H₃PO₄. СИУ: 3Ca²⁺ + 2PO₄³⁻ = Ca₃(PO₄)₂↓.',
      },
      {
        num: 22,
        title: 'Задание №22 · Расчётная задача',
        prompt: 'К 292 г 10%-ного раствора HCl добавили избыток MgS. Вычислите объём выделившегося H₂S (н.у.).',
        maxPoints: 3,
        criteria: 'n(HCl) = 0,8 моль; n(H₂S) = 0,4 моль; V(H₂S) = 8,96 л.',
      },
      {
        num: 23,
        title: 'Задание №23 · Качественные реакции (2 склянки)',
        prompt: 'Распознайте растворы Na₃PO₄ и MgCl₂. Запишите уравнения реакций и признаки.',
        maxPoints: 4,
        criteria: 'Na₃PO₄ + Ba(NO₃)₂ → Ba₃(PO₄)₂↓ (белый); MgCl₂ + 2KOH → Mg(OH)₂↓ (белый).',
      },
    ],
  },

  // ======================== ЕГЭ 10–11 КЛАСС ========================
  {
    id: 'ege-v2',
    tracks: ['EGE', 'EGE_11', 'EGE_10'],
    title: 'ЕГЭ · Вариант №2 (34 задания)',
    subtitle: 'Полный вариант ЕГЭ: Часть 1 (№1–28, автопроверка) + Часть 2 (№29–34)',
    durationMinutes: 210,
    maxPrimary: 56,
    maxScore: 100,
    pdfUrl: '/mocks/ege-var-2.pdf',
    criteriaPdfUrl: '/mocks/ege-var-2.pdf',
    part1: buildPart1Items(
      {
        1: '45', 2: '532', 3: '14', 4: '25', 5: '529', 6: '51', 7: '4231',
        8: '3164', 9: '25', 10: '241', 11: '24', 12: '123', 13: '35', 14: '2415',
        15: '5326', 16: '41', 17: '341', 18: '135', 19: '412', 20: '213',
        21: '2413', 22: '3112', 23: '62', 24: '1352', 25: '241', 26: '16',
        27: '112', 28: '4.48',
      },
      'EGE_11'
    ),
    part2Tasks: [
      {
        num: 29,
        title: 'Задание №29 · ОВР (перечень веществ)',
        prompt: 'Выберите из перечня в КИМ вещества для ОВР с образованием бурого осадка и щёлочи. Составьте уравнение и электронный баланс.',
        maxPoints: 2,
        criteria: '2KMnO₄ + 3KNO₂ + H₂O = 2MnO₂↓ + 3KNO₃ + 2KOH. Окислитель KMnO₄ (Mn⁺⁷), восстановитель KNO₂ (N⁺³).',
      },
      {
        num: 30,
        title: 'Задание №30 · Реакция ионного обмена',
        prompt: 'Выберите вещества для РИО с выделением газа. Запишите молекулярное, полное и сокращённое ионные уравнения.',
        maxPoints: 2,
        criteria: 'Na₂CO₃ + H₂SO₄ = Na₂SO₄ + CO₂↑ + H₂O. СИУ: CO₃²⁻ + 2H⁺ = CO₂↑ + H₂O.',
      },
      {
        num: 31,
        title: 'Задание №31 · 4 реакции неорганической химии',
        prompt: 'Запишите уравнения четырёх описанных реакций (алюминий + углерод → карбид алюминия → метан и т.д. по КИМ).',
        maxPoints: 4,
        criteria: '1) 4Al + 3C = Al₄C₃; 2) Al₄C₃ + 12H₂O = 4Al(OH)₃↓ + 3CH₄↑; 3–4) по тексту КИМ Вариант 2.',
      },
      {
        num: 32,
        title: 'Задание №32 · Органическая цепочка (5 реакций)',
        prompt: 'Напишите уравнения реакций: CaC₂ → C₂H₂ → C₆H₆ → C₆H₅CH₃ → C₆H₅COOH → C₆H₅COOCH₃.',
        maxPoints: 5,
        criteria: 'Карбид кальция → ацетилен → бензол (C акт., t) → толуол (+CH₃Cl/AlCl₃) → бензойная кислота (+KMnO₄/H₂SO₄) → метилбензоат (+CH₃OH, H⁺).',
      },
      {
        num: 33,
        title: 'Задание №33 · Вывод формулы органического вещества',
        prompt: 'Решите задачу №33 из КИМ (5,4 г альдегида + аммиачный раствор Ag₂O). Установите молекулярную и структурную формулы, запишите уравнение.',
        maxPoints: 3,
        criteria: 'Молекулярная формула C₄H₈O. Структурная формула: 2-метилпропаналь (CH₃–CH(CH₃)–CHO).',
      },
      {
        num: 34,
        title: 'Задание №34 · Расчётная задача повышенной сложности',
        prompt: 'Электролиз 234 г 10%-ного раствора NaCl с последующим пропусканием CO₂ (см. условие в КИМ). Найдите массовую долю соли в конечном растворе.',
        maxPoints: 4,
        criteria: 'Эталонный ответ: ω(NaHCO₃) = 3,6%.',
      },
    ],
  },
  {
    id: 'ege-v4',
    tracks: ['EGE', 'EGE_11', 'EGE_10'],
    title: 'ЕГЭ · Вариант №4 (34 задания)',
    subtitle: 'Полный вариант ЕГЭ: Часть 1 (№1–28, автопроверка) + Часть 2 (№29–34)',
    durationMinutes: 210,
    maxPrimary: 56,
    maxScore: 100,
    pdfUrl: '/mocks/ege-var-4.pdf',
    criteriaPdfUrl: '/mocks/ege-var-4.pdf',
    part1: buildPart1Items(
      {
        1: '34', 2: '132', 3: '12', 4: '45', 5: '873', 6: '43', 7: '5342',
        8: '3124', 9: '54', 10: '132', 11: '14', 12: '1345', 13: '12', 14: '1245',
        15: '4612', 16: '31', 17: '432', 18: '13', 19: '231', 20: '342',
        21: '4132', 22: '3221', 23: '54', 24: '2315', 25: '143', 26: '19',
        27: '118.8', 28: '90',
      },
      'EGE_11'
    ),
    part2Tasks: [
      {
        num: 29,
        title: 'Задание №29 · ОВР (перечень веществ)',
        prompt: 'Запишите ОВР из перечня КИМ Варианта 4 с электронным балансом.',
        maxPoints: 2,
        criteria: 'H₂O₂ + 2KI = I₂ + 2KOH. Окислитель H₂O₂ (O⁻¹), восстановитель KI (I⁻).',
      },
      {
        num: 30,
        title: 'Задание №30 · Реакция ионного обмена',
        prompt: 'Запишите РИО с выпадением жёлтого осадка (молекулярное, полное и сокращённое ионные).',
        maxPoints: 2,
        criteria: 'Pb(NO₃)₂ + 2KI = PbI₂↓ + 2KNO₃. СИУ: Pb²⁺ + 2I⁻ = PbI₂↓.',
      },
      {
        num: 31,
        title: 'Задание №31 · 4 реакции неорганической химии',
        prompt: 'Запишите 4 уравнения реакций (разложение дихромата аммония, алюмотермия, реакция с HCl и O₂ — см. КИМ).',
        maxPoints: 4,
        criteria: '(NH₄)₂Cr₂O₇ = Cr₂O₃ + N₂↑ + 4H₂O; Cr₂O₃ + 2Al = 2Cr + Al₂O₃ и далее по тексту КИМ Вариант 4.',
      },
      {
        num: 32,
        title: 'Задание №32 · Органическая цепочка (5 реакций)',
        prompt: 'Пропионат калия → пропионовая кислота → 2-хлорпропионовая кислота → α-аланин (см. КИМ).',
        maxPoints: 5,
        criteria: 'Цепочка к α-аланину (CH₃–CH(NH₂)–COOH) согласно критериям Варианта 4.',
      },
      {
        num: 33,
        title: 'Задание №33 · Вывод формулы органического вещества',
        prompt: 'Решите задачу №33 (8,8 г сложного эфира — см. КИМ). Установите формулу и напишите уравнение.',
        maxPoints: 3,
        criteria: 'Молекулярная формула C₄H₈O₂. Структурная формула: метилпропионат (CH₃–CH₂–COOCH₃).',
      },
      {
        num: 34,
        title: 'Задание №34 · Расчётная задача повышенной сложности',
        prompt: 'Задача на 25 г медного купороса (см. КИМ). Вычислите массовую долю сульфата натрия.',
        maxPoints: 4,
        criteria: 'Эталонный ответ: ω(Na₂SO₄) = 4,3%.',
      },
    ],
  },
  {
    id: 'ege-v6',
    tracks: ['EGE', 'EGE_11', 'EGE_10'],
    title: 'ЕГЭ · Вариант №6 (34 задания)',
    subtitle: 'Полный вариант ЕГЭ: Часть 1 (№1–28, автопроверка) + Часть 2 (№29–34)',
    durationMinutes: 210,
    maxPrimary: 56,
    maxScore: 100,
    pdfUrl: '/mocks/ege-var-6.pdf',
    criteriaPdfUrl: '/mocks/ege-var-6.pdf',
    part1: buildPart1Items(
      {
        1: '45', 2: '435', 3: '12', 4: '15', 5: '291', 6: '13', 7: '3541',
        8: '3142', 9: '52', 10: '342', 11: '12', 12: '145', 13: '23', 14: '2431',
        15: '4521', 16: '52', 17: '243', 18: '245', 19: '314', 20: '432',
        21: '1423', 22: '3122', 23: '52', 24: '1423', 25: '342', 26: '50',
        27: '1204', 28: '62.5',
      },
      'EGE_11'
    ),
    part2Tasks: [
      {
        num: 29,
        title: 'Задание №29 · ОВР (перечень веществ)',
        prompt: 'Запишите ОВР с выделением жёлто-зелёного газа из перечня КИМ Варианта 6.',
        maxPoints: 2,
        criteria: '2KMnO₄ + 16HCl = 2KCl + 2MnCl₂ + 5Cl₂↑ + 8H₂O.',
      },
      {
        num: 30,
        title: 'Задание №30 · Реакция ионного обмена',
        prompt: 'Запишите РИО с выпадением студенистого осадка (КИМ Вариант 6).',
        maxPoints: 2,
        criteria: 'K₂SiO₃ + 2HCl = H₂SiO₃↓ + 2KCl. СИУ: SiO₃²⁻ + 2H⁺ = H₂SiO₃↓.',
      },
      {
        num: 31,
        title: 'Задание №31 · 4 реакции неорганической химии',
        prompt: 'Запишите 4 уравнения (Ca + H₂ → CaH₂ → Ca(OH)₂ → Ca(HCO₃)₂ → CaCO₃).',
        maxPoints: 4,
        criteria: 'Ca + H₂ = CaH₂; CaH₂ + 2H₂O = Ca(OH)₂ + 2H₂↑; Ca(OH)₂ + 2CO₂ = Ca(HCO₃)₂; Ca(HCO₃)₂ =(t)= CaCO₃↓ + CO₂↑ + H₂O.',
      },
      {
        num: 32,
        title: 'Задание №32 · Органическая цепочка (5 реакций)',
        prompt: 'Этилбензол → стирол → фенилацетилен → ацетофенон (см. КИМ Вариант 6).',
        maxPoints: 5,
        criteria: 'Дегидрирование этилбензола → бромирование и отщепление 2HBr → гидратация фенилацетилена по Кучерову в ацетофенон.',
      },
      {
        num: 33,
        title: 'Задание №33 · Вывод формулы органического вещества',
        prompt: 'Решите задачу №33 (8,9 г α-аминокислоты — см. КИМ).',
        maxPoints: 3,
        criteria: 'Молекулярная формула C₃H₇NO₂. Структурная формула: α-аланин (CH₃–CH(NH₂)–COOH).',
      },
      {
        num: 34,
        title: 'Задание №34 · Расчётная задача (пластинка)',
        prompt: 'Железная пластинка массой 30 г в растворе CuSO₄ (см. КИМ Вариант 6).',
        maxPoints: 4,
        criteria: 'Масса пластинки m = 30,8 г; ω(Na₂SO₄) = 10,9%.',
      },
    ],
  },
  {
    id: 'ege-v12',
    tracks: ['EGE', 'EGE_11', 'EGE_10'],
    title: 'ЕГЭ · Вариант №12 (34 задания)',
    subtitle: 'Полный вариант ЕГЭ: Часть 1 (№1–28, автопроверка) + Часть 2 (№29–34)',
    durationMinutes: 210,
    maxPrimary: 56,
    maxScore: 100,
    pdfUrl: '/mocks/ege-var-12.pdf',
    criteriaPdfUrl: '/mocks/ege-var-12.pdf',
    part1: buildPart1Items(
      {
        1: '35', 2: '542', 3: '23', 4: '35', 5: '927', 6: '25', 7: '4251',
        8: '2134', 9: '53', 10: '312', 11: '13', 12: '134', 13: '12', 14: '6213',
        15: '6341', 16: '34', 17: '214', 18: '2345', 19: '431', 20: '412',
        21: '2134', 22: '1312', 23: '34', 24: '2341', 25: '243', 26: '44.8',
        27: '39.6', 28: '50.4',
      },
      'EGE_11'
    ),
    part2Tasks: [
      {
        num: 29,
        title: 'Задание №29 · ОВР (перечень веществ)',
        prompt: 'Запишите ОВР из перечня КИМ Варианта 12 с электронным балансом.',
        maxPoints: 2,
        criteria: '5KClO₃ + 6P = 5KCl + 3P₂O₅.',
      },
      {
        num: 30,
        title: 'Задание №30 · Реакция ионного обмена',
        prompt: 'Запишите РИО нейтрализации (КИМ Вариант 12).',
        maxPoints: 2,
        criteria: 'Ba(OH)₂ + 2HCl = BaCl₂ + 2H₂O. СИУ: H⁺ + OH⁻ = H₂O.',
      },
      {
        num: 31,
        title: 'Задание №31 · 4 реакции неорганической химии',
        prompt: 'Запишите 4 уравнения (KI + H₂SO₄(конц.) → I₂ + H₂S; H₂S → CuS → CuO; окисление иода до HIO₃).',
        maxPoints: 4,
        criteria: '8KI + 5H₂SO₄(конц.) = 4I₂ + H₂S↑ + 4K₂SO₄ + 4H₂O; H₂S + CuSO₄ = CuS↓ + H₂SO₄ и далее по КИМ.',
      },
      {
        num: 32,
        title: 'Задание №32 · Органическая цепочка (5 реакций)',
        prompt: 'Этилен → бромэтан → этиламин → N-метилэтиламин (см. КИМ Вариант 12).',
        maxPoints: 5,
        criteria: 'C₂H₄ + HBr → C₂H₅Br → +NH₃ → C₂H₅NH₂ → +CH₃Br → CH₃–NH–C₂H₅.',
      },
      {
        num: 33,
        title: 'Задание №33 · Вывод формулы органического вещества',
        prompt: 'Решите задачу №33 (5,1 г сложного эфира — см. КИМ Вариант 12).',
        maxPoints: 3,
        criteria: 'Молекулярная формула C₅H₁₀O₂. Структурная формула: втор-бутилформиат HCOO–CH(CH₃)–CH₂–CH₃.',
      },
      {
        num: 34,
        title: 'Задание №34 · Расчётная задача повышенной сложности',
        prompt: 'Задача на 47,4 г перманганата калия (см. КИМ Вариант 12). Вычислите объём выделившегося хлора.',
        maxPoints: 4,
        criteria: 'Эталонный ответ: V(Cl₂) = 12,32 л.',
      },
    ],
  },
  {
    id: 'ege-himfak-v1',
    tracks: ['EGE', 'EGE_11', 'EGE_10'],
    title: 'ЕГЭ · Тренировочный вариант «Химфак»',
    subtitle: 'Авторский вариант повышенной сложности (КИМ PDF + ручная проверка Викторией)',
    durationMinutes: 210,
    maxPrimary: 56,
    maxScore: 100,
    pdfUrl: '/mocks/ege-himfak-v1.pdf',
    criteriaPdfUrl: '/mocks/ege-himfak-v1.pdf',
    part1: Array.from({ length: 28 }, (_, i) => ({
      num: i + 1,
      answer: null, // Manual check by Victoria
      maxPoints: EGE_TWO_POINT.has(i + 1) ? 2 : 1,
      unordered: EGE_UNORDERED.has(i + 1),
    })),
    part2Tasks: [
      { num: 29, title: 'Задание №29 · ОВР', prompt: 'Запишите уравнение ОВР и электронный баланс по КИМ.', maxPoints: 2, criteria: 'Проверяется Викторией по ключу авторского варианта Химфак.' },
      { num: 30, title: 'Задание №30 · РИО', prompt: 'Запишите молекулярное, полное и сокращённое ионные уравнения.', maxPoints: 2, criteria: 'Проверяется Викторией.' },
      { num: 31, title: 'Задание №31 · Неорганические реакции', prompt: 'Запишите 4 уравнения реакций по описанию из КИМ.', maxPoints: 4, criteria: 'Проверяется Викторией.' },
      { num: 32, title: 'Задание №32 · Органическая цепочка', prompt: 'Запишите 5 уравнений органических превращений.', maxPoints: 5, criteria: 'Проверяется Викторией.' },
      { num: 33, title: 'Задание №33 · Органическая задача', prompt: 'Выведите молекулярную и структурную формулы вещества.', maxPoints: 3, criteria: 'Проверяется Викторией.' },
      { num: 34, title: 'Задание №34 · Расчётная задача', prompt: 'Запишите подробное решение расчётной задачи №34.', maxPoints: 4, criteria: 'Проверяется Викторией.' },
    ],
  },
];

function normalizeAnswer(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.');
}

function isDecimal(str) {
  return str.includes('.');
}

export function scoreMockPart1(variant, answersMap = {}) {
  let primaryPoints = 0;
  let maxPart1Points = 0;
  let correctCount = 0;
  let autoCheckableTotal = 0;
  const breakdown = [];

  for (const item of variant.part1) {
    maxPart1Points += item.maxPoints;
    const givenRaw = answersMap[String(item.num)] ?? answersMap[item.num] ?? '';
    const given = normalizeAnswer(givenRaw);

    if (item.answer === null) {
      breakdown.push({
        num: item.num,
        given: given || '—',
        expected: 'Проверка Викторией',
        earned: 0,
        maxPoints: item.maxPoints,
        status: 'manual',
      });
      continue;
    }

    autoCheckableTotal += 1;
    const expected = normalizeAnswer(item.answer);
    let earned = 0;

    if (given) {
      if (isDecimal(expected)) {
        const gNum = Number(given);
        const eNum = Number(expected);
        if (!Number.isNaN(gNum) && Math.abs(gNum - eNum) < 0.001) {
          earned = item.maxPoints;
        }
      } else if (item.unordered) {
        const gSorted = given.split('').sort().join('');
        const eSorted = expected.split('').sort().join('');
        if (gSorted === eSorted) {
          earned = item.maxPoints;
        }
      } else {
        if (given === expected) {
          earned = item.maxPoints;
        } else if (item.maxPoints === 2 && given.length === expected.length) {
          // FIPI 2-point rule: 1 mistake in correspondence = 1 point
          let diffs = 0;
          for (let i = 0; i < expected.length; i += 1) {
            if (given[i] !== expected[i]) diffs += 1;
          }
          if (diffs === 1) earned = 1;
        }
      }
    }

    if (earned === item.maxPoints) correctCount += 1;
    primaryPoints += earned;

    breakdown.push({
      num: item.num,
      given: given || '—',
      expected: item.answer,
      earned,
      maxPoints: item.maxPoints,
      status: earned === item.maxPoints ? 'correct' : earned > 0 ? 'partial' : 'wrong',
    });
  }

  return {
    primaryPoints,
    maxPart1Points,
    correctCount,
    totalQuestions: variant.part1.length,
    autoCheckableTotal,
    breakdown,
  };
}

export function getPublicVariantsForTrack(track) {
  return MOCK_VARIANTS.filter((v) => !track || track === 'ALL' || v.tracks.includes(track)).map((v) => ({
    id: v.id,
    tracks: v.tracks,
    title: v.title,
    subtitle: v.subtitle,
    durationMinutes: v.durationMinutes,
    maxPrimary: v.maxPrimary,
    maxScore: v.maxScore,
    pdfUrl: v.pdfUrl,
    part1Count: v.part1.length,
    part1Meta: v.part1.map(({ num, maxPoints }) => ({ num, maxPoints })),
    part2Tasks: v.part2Tasks.map(({ num, title, prompt, maxPoints }) => ({ num, title, prompt, maxPoints })),
    hasAutoKey: v.part1.some((p) => p.answer !== null),
  }));
}

export function getVariantById(id) {
  return MOCK_VARIANTS.find((v) => v.id === id) || null;
}
