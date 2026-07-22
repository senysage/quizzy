const { joinRoom, recordAnswer, advanceQuestion, buildLeaderboard, buildQuestionPayload } = require('./gameRoom');

function makeRoom(overrides = {}) {
    return {
        code: 'ABCD',
        quizId: 1,
        hostSocketId: 'host-sock',
        quiz: {
            id: 1,
            title: 'Тест',
            questions: [
                { text: 'Вопрос 1', type: 'single', options: ['A', 'B'], correct_answers: ['A'], image_url: null, time_limit: 30, points: 200 },
                { text: 'Вопрос 2', type: 'single', options: ['C', 'D'], correct_answers: ['D'], image_url: null, time_limit: 30, points: 200 }
            ]
        },
        participants: new Map(),
        currentQuestionIndex: -1,
        questionStartTime: null,
        status: 'waiting',
        answersForCurrentQ: new Map(),
        ...overrides
    };
}

describe('joinRoom — вход и переподключение', () => {
    test('новый участник входит в комнату со статусом waiting', () => {
        const room = makeRoom();

        const result = joinRoom(room, 'sock-1', 'Аня', 10);

        expect(result.status).toBe('joined');
        expect(room.participants.size).toBe(1);
        expect(room.participants.get('sock-1').score).toBe(0);
        expect(room.participants.get('sock-1').userId).toBe(10);
    });

    test('нового участника НЕ пускают в уже идущую игру', () => {
        const room = makeRoom({ status: 'playing', currentQuestionIndex: 0 });

        const result = joinRoom(room, 'sock-1', 'Новичок', null);

        expect(result.status).toBe('rejected');
        expect(result.reason).toBe('Квиз уже идёт');
        expect(room.participants.size).toBe(0);
    });

    test('переподключение по имени переносит участника на новый socket и сохраняет очки', () => {
        const room = makeRoom({ status: 'waiting' });
        room.participants.set('old-sock', { name: 'Аня', userId: 10, score: 450, answers: [] });

        const result = joinRoom(room, 'new-sock', 'Аня', 10);

        expect(result.status).toBe('reconnected');
        expect(result.score).toBe(450);
        expect(room.participants.has('old-sock')).toBe(false);
        expect(room.participants.get('new-sock').score).toBe(450);
        expect(room.participants.size).toBe(1);
    });

    test('при переподключении во время игры возвращается текущий вопрос', () => {
        const room = makeRoom({ status: 'playing', currentQuestionIndex: 1 });
        room.participants.set('old-sock', { name: 'Аня', userId: 10, score: 200, answers: [] });

        const result = joinRoom(room, 'new-sock', 'Аня', 10);

        expect(result.question).not.toBeNull();
        expect(result.question.index).toBe(1);
        expect(result.question.text).toBe('Вопрос 2');
        expect(result.question.correct_answers).toBeUndefined();
    });

    test('при переподключении возвращается ранее данный ответ, если он был', () => {
        const room = makeRoom({ status: 'playing', currentQuestionIndex: 0 });
        room.participants.set('old-sock', { name: 'Аня', userId: 10, score: 300, answers: [] });
        room.answersForCurrentQ.set('old-sock', { answer: 'A', isCorrect: true, earned: 300 });

        const result = joinRoom(room, 'new-sock', 'Аня', 10);

        expect(result.previousAnswer).not.toBeNull();
        expect(result.previousAnswer.isCorrect).toBe(true);
        expect(result.previousAnswer.earned).toBe(300);
    });

    test('при переподключении без ранее данного ответа previousAnswer равен null', () => {
        const room = makeRoom({ status: 'playing', currentQuestionIndex: 0 });
        room.participants.set('old-sock', { name: 'Аня', userId: 10, score: 0, answers: [] });

        const result = joinRoom(room, 'new-sock', 'Аня', 10);

        expect(result.previousAnswer).toBeNull();
    });
});

describe('recordAnswer — приём ответа участника', () => {
    function playingRoom() {
        const room = makeRoom({ status: 'playing', currentQuestionIndex: 0, questionStartTime: 1000 });
        room.participants.set('sock-1', { name: 'Аня', userId: 10, score: 0, answers: [] });

        return room;
    }

    test('верный ответ начисляет очки и обновляет счёт участника', () => {
        const room = playingRoom();

        const result = recordAnswer(room, 'sock-1', 'A', 1000);

        expect(result.isCorrect).toBe(true);
        expect(result.earned).toBeGreaterThan(0);
        expect(room.participants.get('sock-1').score).toBe(result.score);
    });

    test('неверный ответ даёт 0 очков', () => {
        const room = playingRoom();

        const result = recordAnswer(room, 'sock-1', 'B', 1000);

        expect(result.isCorrect).toBe(false);
        expect(result.earned).toBe(0);
    });

    test('повторный ответ на тот же вопрос игнорируется (защита от двойного ответа)', () => {
        const room = playingRoom();

        recordAnswer(room, 'sock-1', 'A', 1000);
        const scoreAfterFirst = room.participants.get('sock-1').score;
        const second = recordAnswer(room, 'sock-1', 'A', 1000);

        expect(second).toBeNull();
        expect(room.participants.get('sock-1').score).toBe(scoreAfterFirst);
    });

    test('ответ вне активной игры (статус не playing) не принимается', () => {
        const room = makeRoom({ status: 'waiting' });
        room.participants.set('sock-1', { name: 'Аня', userId: 10, score: 0, answers: [] });

        expect(recordAnswer(room, 'sock-1', 'A', 1000)).toBeNull();
    });

    test('ответ от участника, которого нет в комнате, не принимается', () => {
        const room = playingRoom();

        expect(recordAnswer(room, 'чужой-socket', 'A', 1000)).toBeNull();
    });

    test('allAnswered = true, когда ответили все участники', () => {
        const room = playingRoom();

        const result = recordAnswer(room, 'sock-1', 'A', 1000);

        expect(result.allAnswered).toBe(true);
    });

    test('allAnswered = false, пока ответили не все', () => {
        const room = playingRoom();
        room.participants.set('sock-2', { name: 'Боря', userId: 11, score: 0, answers: [] });

        const result = recordAnswer(room, 'sock-1', 'A', 1000);

        expect(result.allAnswered).toBe(false);
    });
});

describe('advanceQuestion — переход между вопросами и завершение', () => {
    test('первый вызов переводит игру на нулевой вопрос и статус playing', () => {
        const room = makeRoom();

        const result = advanceQuestion(room, 5000);

        expect(result.finished).toBe(false);
        expect(result.question.index).toBe(0);
        expect(room.status).toBe('playing');
        expect(room.questionStartTime).toBe(5000);
    });

    test('сбрасывает ответы предыдущего вопроса', () => {
        const room = makeRoom({ currentQuestionIndex: 0, status: 'playing' });
        room.answersForCurrentQ.set('sock-1', { answer: 'A', isCorrect: true, earned: 300 });

        advanceQuestion(room, 6000);

        expect(room.answersForCurrentQ.size).toBe(0);
    });

    test('после последнего вопроса игра завершается', () => {
        const room = makeRoom({ currentQuestionIndex: 1, status: 'playing' });

        const result = advanceQuestion(room, 7000);

        expect(result.finished).toBe(true);
        expect(room.status).toBe('finished');
        expect(Array.isArray(result.leaderboard)).toBe(true);
    });

    test('итоговый лидерборд отсортирован по убыванию очков', () => {
        const room = makeRoom({ currentQuestionIndex: 1, status: 'playing' });
        room.participants.set('s1', { name: 'Аня', score: 100, answers: [] });
        room.participants.set('s2', { name: 'Боря', score: 500, answers: [] });
        room.participants.set('s3', { name: 'Вика', score: 300, answers: [] });

        const result = advanceQuestion(room, 8000);

        const names = result.leaderboard.map((p) => p.name);
        expect(names).toEqual(['Боря', 'Вика', 'Аня']);
    });
});

describe('вспомогательные функции', () => {
    test('buildQuestionPayload не отдаёт правильные ответы', () => {
        const room = makeRoom();

        const payload = buildQuestionPayload(room.quiz, 0);

        expect(payload.text).toBe('Вопрос 1');
        expect(payload.options).toEqual(['A', 'B']);
        expect(payload.correct_answers).toBeUndefined();
    });

    test('buildLeaderboard с лимитом обрезает список', () => {
        const room = makeRoom();
        room.participants.set('s1', { name: 'Аня', score: 100 });
        room.participants.set('s2', { name: 'Боря', score: 500 });
        room.participants.set('s3', { name: 'Вика', score: 300 });

        const top2 = buildLeaderboard(room, 2);

        expect(top2).toHaveLength(2);
        expect(top2[0].name).toBe('Боря');
    });
});
