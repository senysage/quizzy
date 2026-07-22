const express = require('express');
const http = require('http');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { Server } = require('socket.io');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { createToken, authMiddleware } = require('./auth');
const {
    createRoom,
    getRoom,
    deleteRoom,
    startRoomCleanup,
    buildLeaderboard,
    joinRoom,
    recordAnswer,
    advanceQuestion
} = require('./gameRoom');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL }
});

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Только изображения'));
        }

        cb(null, true);
    }
});

app.post('/api/upload', authMiddleware, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Файл не загружен' });

    const url = `${process.env.SERVER_URL}/uploads/${req.file.filename}`;

    res.json({ url });
});

app.get('/', (req, res) => {
    res.json({ message: 'Quizzy API работает 🎉' });
});

app.post('/api/register', (req, res) => {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'Заполните все поля' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
        return res.status(400).json({ error: 'Email уже занят' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = db
        .prepare('INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)')
        .run(email, hash, name, role || 'participant');

    const user = { id: result.lastInsertRowid, email, name, role: role || 'participant' };
    const token = createToken(user);

    res.json({ user, token });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const safeUser = { id: user.id, email: user.email, name: user.name, role: user.role };
    const token = createToken(safeUser);

    res.json({ user: safeUser, token });
});

app.get('/api/quizzes', authMiddleware, (req, res) => {
    const quizzes = db.prepare(`
        SELECT q.*, (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS questionCount
        FROM quizzes q WHERE owner_id = ? ORDER BY created_at DESC
    `).all(req.user.id);

    res.json(quizzes);
});

app.get('/api/quizzes/:id', authMiddleware, (req, res) => {
    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);

    if (!quiz) return res.status(404).json({ error: 'Квиз не найден' });

    const questions = db.prepare('SELECT * FROM questions WHERE quiz_id = ? ORDER BY order_num').all(req.params.id);
    questions.forEach((q) => {
        q.options = JSON.parse(String(q.options));
        q.correct_answers = JSON.parse(String(q.correct_answers));
    });

    res.json({ ...quiz, questions });
});

app.post('/api/quizzes', authMiddleware, (req, res) => {
    const { title, description, category } = req.body;
    const result = db
        .prepare('INSERT INTO quizzes (title, description, category, owner_id) VALUES (?, ?, ?, ?)')
        .run(title || 'Новый квиз', description || '', category || 'general', req.user.id);

    res.json({ id: result.lastInsertRowid, title, description, category });
});

app.put('/api/quizzes/:id', authMiddleware, (req, res) => {
    const { title, description, category, questions } = req.body;
    const quizId = parseInt(req.params.id);
    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ? AND owner_id = ?').get(quizId, req.user.id);

    if (!quiz) return res.status(404).json({ error: 'Квиз не найден' });

    db.prepare('UPDATE quizzes SET title = ?, description = ?, category = ? WHERE id = ?')
        .run(title, description, category || 'general', quizId);
    db.prepare('DELETE FROM questions WHERE quiz_id = ?').run(quizId);

    const insert = db.prepare(`
        INSERT INTO questions (quiz_id, text, type, options, correct_answers, image_url, time_limit, points, order_num)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    questions.forEach((q, i) => {
        insert.run(
            quizId,
            q.text,
            q.type || 'single',
            JSON.stringify(q.options || []),
            JSON.stringify(q.correct_answers || []),
            q.image_url || null,
            q.time_limit || 30,
            q.points || 200,
            i
        );
    });

    res.json({ ok: true });
});

app.delete('/api/quizzes/:id', authMiddleware, (req, res) => {
    db.prepare('DELETE FROM quizzes WHERE id = ? AND owner_id = ?').run(req.params.id, req.user.id);

    res.json({ ok: true });
});

app.get('/api/history', authMiddleware, (req, res) => {
    const history = db.prepare('SELECT * FROM game_history WHERE user_id = ? ORDER BY played_at DESC').all(req.user.id);

    res.json(history);
});

app.get('/api/host-history', authMiddleware, (req, res) => {
    const sessions = db.prepare(`
        SELECT
            game_session,
            quiz_title,
            COUNT(*) as participants,
            MAX(played_at) as played_at,
            (SELECT user_name FROM game_history h2
                WHERE h2.game_session = h1.game_session AND h2.rank = 1) as winner_name,
            (SELECT score FROM game_history h2
                WHERE h2.game_session = h1.game_session AND h2.rank = 1) as winner_score
        FROM game_history h1
        WHERE host_user_id = ?
        GROUP BY game_session
        ORDER BY played_at DESC
    `).all(req.user.id);

    res.json(sessions);
});

function revealAnswer(code) {
    const room = getRoom(code);
    if (!room) return;

    const question = room.quiz.questions[room.currentQuestionIndex];
    const leaderboard = buildLeaderboard(room, 10);

    io.to(code).emit('game:question-end', {
        correct_answers: question.correct_answers,
        leaderboard
    });
}

function saveGameHistory(room, leaderboard) {
    const sessionId = `${room.quizId}-${Date.now()}`;
    const insertHistory = db.prepare(`
        INSERT INTO game_history (quiz_id, quiz_title, host_user_id, game_session, user_id, user_name, score, rank, total_participants)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    leaderboard.forEach((p, i) => {
        insertHistory.run(
            room.quizId,
            room.quiz.title,
            room.hostUserId || null,
            sessionId,
            p.userId || null,
            p.name,
            p.score,
            i + 1,
            leaderboard.length
        );
    });
}

io.on('connection', (socket) => {
    console.log('🔌 Подключился:', socket.id);

    socket.on('host:create-room', async ({ quizId, token }) => {
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(quizId);

            if (!quiz) return socket.emit('error', { message: 'Квиз не найден' });
            if (quiz.owner_id !== payload.id) return socket.emit('error', { message: 'Нет прав на этот квиз' });

            const questions = db.prepare('SELECT * FROM questions WHERE quiz_id = ? ORDER BY order_num').all(quizId);
            if (questions.length === 0) {
                return socket.emit('error', { message: 'В квизе нет вопросов' });
            }

            questions.forEach((q) => {
                q.options = JSON.parse(String(q.options));
                q.correct_answers = JSON.parse(String(q.correct_answers));
            });

            const room = createRoom({ ...quiz, questions }, socket.id);
            room.hostUserId = quiz.owner_id;

            socket.join(room.code);
            socket.emit('host:room-created', {
                code: room.code,
                quiz: { title: room.quiz.title, questionCount: questions.length }
            });

            console.log(`🎮 Создана комната ${room.code} для квиза "${quiz.title}"`);
        } catch (e) {
            console.error(e);

            socket.emit('error', { message: 'Ошибка создания комнаты' });
        }
    });

    socket.on('participant:join', ({ code, name, userId }) => {
        const room = getRoom(code);
        if (!room) return socket.emit('error', { message: 'Комната не найдена' });

        const result = joinRoom(room, socket.id, name, userId);

        if (result.status === 'rejected') {
            return socket.emit('error', { message: result.reason });
        }

        socket.join(room.code);

        if (result.status === 'reconnected') {
            socket.emit('participant:joined', {
                code: room.code,
                quizTitle: room.quiz.title,
                reconnected: true,
                score: result.score
            });

            if (result.question) {
                socket.emit('game:question', result.question);

                if (result.previousAnswer) {
                    socket.emit('participant:answer-received', result.previousAnswer);
                }
            }

            console.log(`🔄 ${name} переподключился к комнате ${code}`);
            return;
        }

        // result.status === 'joined'
        socket.emit('participant:joined', {
            code: room.code,
            quizTitle: room.quiz.title
        });

        io.to(room.hostSocketId).emit('host:participants-update', {
            participants: Array.from(room.participants.values()).map((p) => ({
                name: p.name,
                score: p.score
            }))
        });

        console.log(`👤 ${name} зашёл в комнату ${code}`);
    });

    socket.on('host:next-question', ({ code }) => {
        const room = getRoom(code);
        if (!room || room.hostSocketId !== socket.id) return;

        const result = advanceQuestion(room, Date.now());

        if (result.finished) {
            saveGameHistory(room, result.leaderboard);

            io.to(code).emit('game:finished', { leaderboard: result.leaderboard });
            console.log(`🏁 Квиз ${code} завершён`);
            return;
        }

        io.to(code).emit('game:question', result.question);
        console.log(`▶️ Вопрос ${room.currentQuestionIndex + 1} в комнате ${code}`);

        const limitMs = (result.question.time_limit || 30) * 1000;
        setTimeout(() => {
            const r = getRoom(code);
            if (!r || r.currentQuestionIndex !== result.question.index) return;
            revealAnswer(code);
        }, limitMs);
    });

    socket.on('host:stop-game', ({ code }) => {
        const room = getRoom(code);

        if (!room || room.hostSocketId !== socket.id) return;

        const leaderboard = buildLeaderboard(room);

        if (room.currentQuestionIndex >= 0) {
            saveGameHistory(room, leaderboard);
        }

        room.status = 'finished';
        io.to(code).emit('game:finished', { leaderboard });

        console.log(`⏹ Квиз ${code} остановлен организатором`);
    });

    socket.on('host:reveal-answer', ({ code }) => {
        const room = getRoom(code);

        if (!room || room.hostSocketId !== socket.id) return;
        if (room.status !== 'playing') return;

        revealAnswer(code);
    });

    socket.on('participant:answer', ({ code, answer }) => {
        const room = getRoom(code);
        const result = recordAnswer(room, socket.id, answer, Date.now());
        if (!result) return;

        socket.emit('participant:answer-received', {
            isCorrect: result.isCorrect,
            earned: result.earned,
            score: result.score
        });

        if (result.allAnswered) {
            revealAnswer(code);
        }
    });

    socket.on('disconnect', () => {
        console.log('❌ Отключился:', socket.id);

        for (const [code, room] of rooms.entries()) {
            if (room.hostSocketId === socket.id) {
                io.to(code).emit('game:host-left');
                deleteRoom(code);

                console.log(`⌫ Комната ${code} удалена (хост ушёл)`);

                return;
            }

            if (room.participants.has(socket.id)) {
                room.participants.delete(socket.id);

                io.to(room.hostSocketId).emit('host:participants-update', {
                    participants: Array.from(room.participants.values()).map((p) => ({
                        name: p.name,
                        score: p.score
                    }))
                });
            }
        }
    });
});

const { rooms } = require('./gameRoom');

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
    startRoomCleanup();
});
