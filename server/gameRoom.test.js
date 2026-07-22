const { calculateScore, checkAnswer } = require('./gameRoom');

describe('calculateScore — подсчёт очков за ответ', () => {
    test('за неверный ответ даёт 0 очков', () => {
        const question = { points: 200, time_limit: 30 };
        expect(calculateScore(question, false, 5000)).toBe(0);
    });

    test('за мгновенный верный ответ даёт базу + максимальный бонус (×1.5)', () => {
        const question = { points: 200, time_limit: 30 };
        expect(calculateScore(question, true, 0)).toBe(300);
    });

    test('за верный ответ на самом краю времени даёт только базу, без бонуса', () => {
        const question = { points: 200, time_limit: 30 };
        expect(calculateScore(question, true, 30000)).toBe(200);
    });

    test('за верный ответ на середине времени даёт половину бонуса', () => {
        const question = { points: 200, time_limit: 30 };
        expect(calculateScore(question, true, 15000)).toBe(250);
    });

    test('использует значения по умолчанию (200 очков, 30 сек), если они не заданы', () => {
        expect(calculateScore({}, true, 0)).toBe(300);
    });

    test('не уходит в минус, если ответ пришёл уже после лимита', () => {
        const question = { points: 200, time_limit: 30 };
        expect(calculateScore(question, true, 999999)).toBe(200);
    });
});

describe('checkAnswer — проверка правильности ответа', () => {
    test('верный одиночный ответ засчитывается', () => {
        const question = { correct_answers: ['A'] };
        expect(checkAnswer(question, 'A')).toBe(true);
    });

    test('неверный одиночный ответ не засчитывается', () => {
        const question = { correct_answers: ['A'] };
        expect(checkAnswer(question, 'B')).toBe(false);
    });

    test('множественный ответ верен независимо от порядка вариантов', () => {
        const question = { correct_answers: ['A', 'B'] };
        expect(checkAnswer(question, ['B', 'A'])).toBe(true);
    });

    test('неполный множественный ответ не засчитывается', () => {
        const question = { correct_answers: ['A', 'B'] };
        expect(checkAnswer(question, ['A'])).toBe(false);
    });

    test('correct_answers в виде JSON-строки корректно разбирается', () => {
        const question = { correct_answers: '["A"]' };
        expect(checkAnswer(question, 'A')).toBe(true);
    });

    test('битые данные не роняют функцию, а возвращают false', () => {
        const question = { correct_answers: '{не JSON' };
        expect(checkAnswer(question, 'A')).toBe(false);
    });
});
