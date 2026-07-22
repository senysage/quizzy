const rooms = new Map();

function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;

    do {
        code = '';
        for (let i = 0; i < 4; i++) {
            code += chars[Math.floor(Math.random() * chars.length)];
        }
    } while (rooms.has(code));

    return code;
}

function createRoom(quiz, hostSocketId) {
    const code = generateRoomCode();
    const now = Date.now();
    const room = {
        code,
        quizId: quiz.id,
        hostSocketId,
        quiz,
        participants: new Map(),
        currentQuestionIndex: -1,
        questionStartTime: null,
        status: 'waiting',
        answersForCurrentQ: new Map(),
        createdAt: now,
        lastActivity: now
    };

    rooms.set(code, room);
    return room;
}

function getRoom(code) {
    const room = rooms.get(code?.toUpperCase());
    if (room) room.lastActivity = Date.now();

    return room;
}

function deleteRoom(code) {
    rooms.delete(code?.toUpperCase());
}

function cleanupStaleRooms(maxAgeMs) {
    const now = Date.now();
    let removed = 0;

    for (const [code, room] of rooms.entries()) {
        if (now - room.lastActivity > maxAgeMs) {
            rooms.delete(code);
            removed++;
        }
    }

    if (removed > 0) {
        console.log(`🧹 Очищено неактивных комнат: ${removed} (осталось ${rooms.size})`);
    }

    return removed;
}

function startRoomCleanup(intervalMs = 15 * 60 * 1000, maxAgeMs = 60 * 60 * 1000) {
    const timer = setInterval(() => cleanupStaleRooms(maxAgeMs), intervalMs);
    timer.unref?.();

    return timer;
}

function buildQuestionPayload(quiz, index) {
    const q = quiz.questions[index];

    return {
        index,
        total: quiz.questions.length,
        text: q.text,
        type: q.type,
        options: q.options,
        image_url: q.image_url,
        time_limit: q.time_limit
    };
}

function buildLeaderboard(room, limit) {
    const sorted = Array.from(room.participants.values()).sort((a, b) => b.score - a.score);

    return typeof limit === 'number' ? sorted.slice(0, limit) : sorted;
}

function joinRoom(room, socketId, name, userId) {
    let existingSocketId = null;
    let existingParticipant = null;

    for (const [sid, p] of room.participants.entries()) {
        if (p.name === name) {
            existingParticipant = p;
            existingSocketId = sid;
            break;
        }
    }

    if (existingParticipant) {
        room.participants.delete(existingSocketId);
        room.participants.set(socketId, existingParticipant);

        const result = {
            status: 'reconnected',
            participant: existingParticipant,
            score: existingParticipant.score,
            question: null,
            previousAnswer: null
        };

        if (room.status === 'playing') {
            result.question = buildQuestionPayload(room.quiz, room.currentQuestionIndex);

            const prev = room.answersForCurrentQ.get(existingSocketId) || room.answersForCurrentQ.get(socketId);
            if (prev) {
                result.previousAnswer = {
                    isCorrect: prev.isCorrect,
                    earned: prev.earned,
                    score: existingParticipant.score
                };
            }
        }

        return result;
    }

    if (room.status !== 'waiting') {
        return { status: 'rejected', reason: 'Квиз уже идёт' };
    }

    const participant = { name, userId: userId || null, score: 0, answers: [] };
    room.participants.set(socketId, participant);

    return { status: 'joined', participant };
}

function recordAnswer(room, socketId, answer, now) {
    if (!room || room.status !== 'playing') return null;

    const participant = room.participants.get(socketId);
    if (!participant) return null;
    if (room.answersForCurrentQ.has(socketId)) return null;

    const timeTaken = now - room.questionStartTime;
    const question = room.quiz.questions[room.currentQuestionIndex];
    const isCorrect = checkAnswer(question, answer);
    const earned = calculateScore(question, isCorrect, timeTaken);

    participant.score += earned;
    participant.answers.push({
        questionIndex: room.currentQuestionIndex,
        answer,
        isCorrect,
        earned
    });
    room.answersForCurrentQ.set(socketId, { answer, isCorrect, earned });

    return {
        isCorrect,
        earned,
        score: participant.score,
        allAnswered: room.answersForCurrentQ.size === room.participants.size
    };
}

function advanceQuestion(room, now) {
    room.currentQuestionIndex++;
    room.answersForCurrentQ = new Map();

    if (room.currentQuestionIndex >= room.quiz.questions.length) {
        room.status = 'finished';

        return { finished: true, leaderboard: buildLeaderboard(room) };
    }

    room.questionStartTime = now;
    room.status = 'playing';

    return { finished: false, question: buildQuestionPayload(room.quiz, room.currentQuestionIndex) };
}

function calculateScore(question, isCorrect, timeTakenMs) {
    if (!isCorrect) return 0;
    const basePoints = question.points || 200;
    const timeLimitMs = (question.time_limit || 30) * 1000;
    const speedRatio = Math.max(0, 1 - timeTakenMs / timeLimitMs);
    const speedBonus = Math.floor(basePoints * 0.5 * speedRatio);

    return basePoints + speedBonus;
}

function checkAnswer(question, userAnswer) {
    let correct;

    try {
        correct =
            typeof question.correct_answers === 'string'
                ? JSON.parse(question.correct_answers)
                : question.correct_answers;
    } catch (e) {
        console.error('Битые данные correct_answers:', question.correct_answers);

        return false;
    }

    if (!Array.isArray(correct)) correct = [correct];
    if (!Array.isArray(userAnswer)) userAnswer = [userAnswer];
    if (correct.length !== userAnswer.length) return false;

    const sortedCorrect = [...correct].sort();
    const sortedUser = [...userAnswer].sort();

    return sortedCorrect.every((v, i) => v === sortedUser[i]);
}

module.exports = {
    rooms,
    createRoom,
    getRoom,
    deleteRoom,
    startRoomCleanup,
    buildQuestionPayload,
    buildLeaderboard,
    joinRoom,
    recordAnswer,
    advanceQuestion,
    calculateScore,
    checkAnswer
};
