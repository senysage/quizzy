import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_URL } from '../api';
import Leaderboard from '../components/Leaderboard';
import QuestionCard from '../components/QuestionCard';
import EmptyState from '../components/EmptyState';

export default function PlayGame() {
    const navigate = useNavigate();
    const socketRef = useRef(null);
    const [phase, setPhase] = useState('connecting');
    const [quizTitle, setQuizTitle] = useState('');
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [selectedAnswers, setSelectedAnswers] = useState([]);
    const [feedback, setFeedback] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(0);
    const [myName, setMyName] = useState('');

    useEffect(() => {
        const code = sessionStorage.getItem('joinCode');
        const name = sessionStorage.getItem('joinName');

        if (!code || !name) {
            navigate('/join');
            return;
        }

        setMyName(name);

        const socket = io(API_URL);
        socketRef.current = socket;

        socket.on('connect', () => {
            const savedUser = localStorage.getItem('user');
            const userId = savedUser ? JSON.parse(savedUser).id : null;
            socket.emit('participant:join', { code, name, userId });
        });

        socket.on('participant:joined', ({ quizTitle, score }) => {
            setQuizTitle(quizTitle);

            if (typeof score === 'number') setScore(score);

            setPhase('lobby');
        });

        socket.on('game:question', (q) => {
            setCurrentQuestion(q);
            setSelectedAnswers([]);
            setFeedback(null);
            setPhase('question');
            setTimeLeft(q.time_limit);
        });

        socket.on('participant:answer-received', ({ isCorrect, earned, score }) => {
            setFeedback({ isCorrect, earned });
            setScore(score);
            setPhase('answered');
        });

        socket.on('game:question-end', ({ leaderboard }) => {
            setLeaderboard(leaderboard);
            setPhase('reveal');
        });

        socket.on('game:finished', ({ leaderboard }) => {
            setLeaderboard(leaderboard);
            setPhase('finished');
        });

        socket.on('game:host-left', () => {
            alert('Организатор завершил квиз');
            navigate('/');
        });

        socket.on('error', ({ message }) => {
            alert(message);
            navigate('/join');
        });

        return () => socket.disconnect();
    }, [navigate]);

    useEffect(() => {
        if (phase !== 'question' || timeLeft <= 0) return;

        const t = setInterval(() =>
            setTimeLeft((prev) => Math.max(0, prev - 1)), 1000);

        return () => clearInterval(t);
    }, [phase, timeLeft]);

    function toggleAnswer(idx) {
        if (currentQuestion.type === 'single') {
            setSelectedAnswers([idx]);
        } else {
            setSelectedAnswers((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
        }
    }

    function submitAnswer() {
        if (selectedAnswers.length === 0) return;

        const code = sessionStorage.getItem('joinCode');

        socketRef.current.emit('participant:answer', { code, answer: selectedAnswers });
    }

    if (phase === 'connecting')
        return (<div className="container text-center" style={{ paddingTop: 80 }}>Подключаемся...</div>);

    if (phase === 'lobby') {
        return (
            <EmptyState
                emoji="⏳"
                title="Вы в комнате!"
                subtitle={`${quizTitle} — ждём пока организатор запустит квиз...`}
            />
        );
    }

    if (phase === 'question') {
        return (
            <QuestionPhase
                question={currentQuestion}
                timeLeft={timeLeft}
                selectedAnswers={selectedAnswers}
                onToggle={toggleAnswer}
                onSubmit={submitAnswer}
            />
        );
    }

    if (phase === 'answered') {
        return (
            <EmptyState
                emoji={feedback?.isCorrect ? '✅' : '⏳'}
                title="Ответ принят!"
                subtitle={`Ваш счёт: ${score}`}
            />
        );
    }

    if (phase === 'reveal')
        return <RevealPhase feedback={feedback} leaderboard={leaderboard} myName={myName} />;

    if (phase === 'finished')
        return <FinishedPhase score={score} leaderboard={leaderboard} myName={myName} onBack={() => navigate('/dashboard')} />;

    return null;
}

function QuestionPhase({ question, timeLeft, selectedAnswers, onToggle, onSubmit }) {
    return (
        <div className="container" style={{ paddingTop: 24, maxWidth: 700 }}>
            <div className="flex-between mb-24">
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                    Вопрос {question.index + 1} из {question.total}
                </div>

                <div
                    style={{
                        fontFamily: 'var(--font-head)',
                        fontWeight: 700,
                        fontSize: 20,
                        color: timeLeft > 10 ? 'var(--accent3)' : 'var(--accent2)'
                    }}
                >
                    ⏱ {timeLeft}с
                </div>
            </div>

            <QuestionCard question={question} selectedAnswers={selectedAnswers} onSelect={onToggle} />

            <button
                onClick={onSubmit}
                disabled={selectedAnswers.length === 0}
                className="btn btn-primary btn-lg btn-full"
                style={{ marginTop: 24 }}
            >
                Ответить
            </button>
        </div>
    );
}

function RevealPhase({ feedback, leaderboard, myName }) {
    return (
        <div className="container" style={{ paddingTop: 24, maxWidth: 500 }}>
            {feedback && (
                <div className="text-center mb-24">
                    <div style={{ fontSize: 48, marginBottom: 8 }}>{feedback.isCorrect ? '🎉' : '😔'}</div>

                    <h2 style={{ fontFamily: 'var(--font-head)', fontSize: 22 }}>
                        {feedback.isCorrect ? `Верно! +${feedback.earned}` : 'Неверно'}
                    </h2>
                </div>
            )}

            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
                Лидеры
            </div>

            <Leaderboard items={leaderboard} highlightName={myName} compact />
        </div>
    );
}

function FinishedPhase({ score, leaderboard, myName, onBack }) {
    return (
        <div className="container text-center" style={{ paddingTop: 40 }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🏆</div>

            <h1 style={{ fontFamily: 'var(--font-head)', fontWeight: 900, fontSize: 32, marginBottom: 8 }}>
                Итоги квиза
            </h1>

            <p style={{ color: 'var(--muted)', marginBottom: 32 }}>
                Ваш счёт: <strong>{score}</strong>
            </p>

            <Leaderboard items={leaderboard} highlightName={myName} />

            <button onClick={onBack} className="btn btn-primary" style={{ marginTop: 24 }}>
                В кабинет
            </button>
        </div>
    );
}
