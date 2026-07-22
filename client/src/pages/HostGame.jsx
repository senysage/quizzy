import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_URL } from '../api';
import Leaderboard from '../components/Leaderboard';
import QuestionCard from '../components/QuestionCard';
import RoomCode from '../components/RoomCode';

export default function HostGame() {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const socketRef = useRef(null);
    const [roomCode, setRoomCode] = useState('');
    const [quizInfo, setQuizInfo] = useState(null);
    const [participants, setParticipants] = useState([]);
    const [phase, setPhase] = useState('connecting');
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);

    useEffect(() => {
        const socket = io(API_URL);
        socketRef.current = socket;

        socket.on('connect', () => {
            socket.emit('host:create-room', { quizId: parseInt(quizId), token: localStorage.getItem('token') });
        });

        socket.on('host:room-created', ({ code, quiz }) => {
            setRoomCode(code);
            setQuizInfo(quiz);
            setPhase('lobby');
        });

        socket.on('host:participants-update', ({ participants }) => setParticipants(participants));

        socket.on('game:question', (q) => {
            setCurrentQuestion(q);
            setPhase('question');
        });

        socket.on('game:question-end', ({ leaderboard }) => {
            setLeaderboard(leaderboard);
            setPhase('reveal');
        });

        socket.on('game:finished', ({ leaderboard }) => {
            setLeaderboard(leaderboard);
            setPhase('finished');
        });

        socket.on('error', ({ message }) => alert(message));

        return () => socket.disconnect();
    }, [quizId]);

    const nextQuestion = () => socketRef.current.emit('host:next-question', { code: roomCode });
    const skipQuestion = () => socketRef.current.emit('host:reveal-answer', { code: roomCode });
    const stopGame = () => {
        if (!confirm('Завершить квиз сейчас? Будут подведены итоги.')) return;
        socketRef.current.emit('host:stop-game', { code: roomCode });
    };

    if (phase === 'connecting') return <div className="container">Создаём комнату...</div>;
    if (phase === 'lobby')
        return (
            <LobbyPhase
                code={roomCode}
                quizTitle={quizInfo?.title}
                participants={participants}
                onStart={nextQuestion}
                onStop={stopGame}
            />
        );

    if (phase === 'question') return <QuestionPhase question={currentQuestion} onSkip={skipQuestion} onStop={stopGame} />;
    if (phase === 'reveal') return <RevealPhase leaderboard={leaderboard} onNext={nextQuestion} onStop={stopGame} />;
    if (phase === 'finished') return <FinishedPhase leaderboard={leaderboard} onBack={() => navigate('/dashboard')} />;

    return null;
}

function LobbyPhase({ code, quizTitle, participants, onStart, onStop }) {
    return (
        <div className="container text-center" style={{ paddingTop: 40 }}>
            <h2
                style={{
                    fontFamily: 'var(--font-head)',
                    fontSize: 18,
                    color: 'var(--muted)',
                    marginBottom: 8
                }}
            >
                {quizTitle}
            </h2>

            <p style={{ color: 'var(--muted)', marginBottom: 24 }}>Код комнаты</p>
            <RoomCode code={code} />

            <p style={{ color: 'var(--muted)', marginBottom: 32 }}>Участники открывают сайт и вводят этот код</p>

            <div className="card" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'left' }}>
                <div className="flex-between mb-16">
                    <div style={{ fontWeight: 600 }}>Участники ({participants.length})</div>
                </div>

                {participants.length === 0 ? (
                    <div className="text-muted text-center" style={{ padding: 20 }}>
                        Ждём участников...
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {participants.map((p, i) => (
                            <div key={i} className="chip" style={{ padding: '8px 14px', fontSize: 13 }}>
                                {p.name}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div style={{ display: 'flex', gap: 12, width: 560, margin: '24px auto 0', justifyContent: 'center' }}>
                <button onClick={onStop} className="btn btn-danger">
                    ⏹ Закрыть комнату
                </button>

                <button onClick={onStart} disabled={participants.length === 0} className="btn btn-primary btn-lg">
                    ▶ Начать квиз ({participants.length} участников)
                </button>
            </div>
        </div>
    );
}

function QuestionPhase({ question, onSkip, onStop }) {
    return (
        <div className="container text-center" style={{ paddingTop: 40 }}>
            <div style={{ color: 'var(--muted)', marginBottom: 16 }}>
                Вопрос {question.index + 1} из {question.total}
            </div>
            <QuestionCard question={question} interactive={false} />

            <p style={{ marginTop: 32, color: 'var(--muted)' }}>⏱ Ждём ответов участников...</p>

            <div
                style={{
                    display: 'flex',
                    gap: 12,
                    justifyContent: 'center',
                    marginTop: 24,
                    flexWrap: 'wrap'
                }}
            >
                <button onClick={onStop} className="btn btn-danger btn-sm">
                    ⏹ Завершить квиз
                </button>

                <button onClick={onSkip} className="btn btn-secondary btn-sm">
                    Пропустить вопрос
                </button>
            </div>
        </div>
    );
}

function RevealPhase({ leaderboard, onNext, onStop }) {
    return (
        <div className="container text-center" style={{ paddingTop: 40 }}>
            <h2 style={{ fontFamily: 'var(--font-head)', fontSize: 22, marginBottom: 24 }}>Лидеры</h2>
            <Leaderboard items={leaderboard} />

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
                <button onClick={onStop} className="btn btn-danger">
                    ⏹ Завершить
                </button>

                <button onClick={onNext} className="btn btn-primary btn-lg">
                    Следующий вопрос
                </button>
            </div>
        </div>
    );
}

function FinishedPhase({ leaderboard, onBack }) {
    return (
        <div className="container text-center" style={{ paddingTop: 40 }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🏆</div>

            <h1 style={{ fontFamily: 'var(--font-head)', fontWeight: 900, fontSize: 32, marginBottom: 32 }}>
                Итоги квиза
            </h1>
            <Leaderboard items={leaderboard} />

            <button onClick={onBack} className="btn btn-primary" style={{ marginTop: 24 }}>
                В кабинет
            </button>
        </div>
    );
}
