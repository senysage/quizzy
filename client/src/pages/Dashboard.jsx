import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import QuizCard from '../components/QuizCard';

export default function Dashboard({ user }) {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [history, setHistory] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) {
            navigate('/auth');

            return;
        }

        loadData();
    }, [user]);

    async function loadData() {
        try {
            const isOrganizer = user?.role === 'organizer';
            const [q, h] = await Promise.all([
                api('/api/quizzes'),
                api(isOrganizer ? '/api/host-history' : '/api/history')
            ]);

            setQuizzes(q);
            setHistory(h);
        } catch (e) {
            console.error(e);
        }

        setLoading(false);
    }

    async function createNewQuiz() {
        const data = await api('/api/quizzes', {
            method: 'POST',
            body: JSON.stringify({ title: 'Новый квиз', description: '' })
        });

        navigate(`/editor/${data.id}`);
    }

    async function deleteQuiz(id) {
        if (!confirm('Удалить квиз?')) return;

        try {
            await api(`/api/quizzes/${id}`, { method: 'DELETE' });
            await loadData();
        } catch (err) {
            alert('Ошибка удаления: ' + err.message);
        }
    }

    if (loading) return <div className="container">Загрузка...</div>;

    const totalQuestions = quizzes.reduce((sum, q) => sum + (q.questionCount || 0), 0);

    return (
        <div className="container">
            <div className="flex-between mb-24" style={{ marginTop: 16 }}>
                <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 24, fontWeight: 700 }}>
                    {user?.role === 'organizer' ? 'Мои квизы' : 'Личный кабинет'}
                </h1>

                {user?.role === 'organizer' ? (
                    <button className="btn btn-primary" onClick={createNewQuiz}>+ Создать квиз</button>
                ) : (
                    <button className="btn btn-primary" onClick={() => navigate('/join')}>🎮 Войти в квиз</button>
                )}
            </div>

            <Stats
                quizzesCount={quizzes.length}
                gamesCount={history.length}
                totalQuestions={totalQuestions}
                isOrganizer={user?.role === 'organizer'}
            />

            {user?.role === 'organizer' && (
                <QuizzesGrid
                    quizzes={quizzes}
                    onEdit={(id) => navigate(`/editor/${id}`)}
                    onStart={(id) => navigate(`/host/${id}`)}
                    onDelete={deleteQuiz}
                />
            )}

            {history.length > 0 && <HistoryList history={history} isOrganizer={user?.role === 'organizer'} />}
        </div>
    );
}

function Stats({ quizzesCount, gamesCount, totalQuestions, isOrganizer }) {
    const items = isOrganizer
        ? [
            { value: quizzesCount, label: 'Квизов создано', color: 'var(--accent)' },
            { value: gamesCount, label: 'Проведено квизов', color: 'var(--accent3)' },
            { value: totalQuestions, label: 'Вопросов создано', color: 'var(--accent2)' }
        ] : [{ value: gamesCount, label: 'Игр сыграно', color: 'var(--accent3)' }];

    return (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${items.length}, 1fr)`,
                gap: 12,
                marginBottom: 32
            }}
        >
            {items.map((item, i) => (
                <div key={i} className="card" style={{ textAlign: 'center', padding: 18 }}>
                    <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 28, color: item.color }}>
                        {item.value}
                    </div>

                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{item.label}</div>
                </div>
            ))}
        </div>
    );
}

function QuizzesGrid({ quizzes, onEdit, onStart, onDelete }) {
    if (quizzes.length === 0) {
        return (
            <div className="card text-center text-muted" style={{ padding: 40 }}>
                У вас пока нет квизов. Создайте первый!
            </div>
        );
    }

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {quizzes.map((q, i) => (
                <QuizCard
                    key={q.id}
                    quiz={q}
                    index={i}
                    onEdit={() => onEdit(q.id)}
                    onStart={() => onStart(q.id)}
                    onDelete={() => onDelete(q.id)}
                />
            ))}
        </div>
    );
}

function HistoryList({ history, isOrganizer }) {
    return (
        <>
            <div
                style={{
                    fontFamily: 'var(--font-head)',
                    fontWeight: 700,
                    fontSize: 14,
                    color: 'var(--muted)',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    marginTop: 32,
                    marginBottom: 14
                }}
            >

                {isOrganizer ? 'История проведённых квизов' : 'История игр'}
            </div>

            {history.map((h, i) => (
                <div key={i} className="card flex-between" style={{ padding: 14, marginBottom: 8 }}>
                    <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{h.quiz_title}</div>

                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                            {new Date(h.played_at).toLocaleString('ru-RU')}
                            {isOrganizer && ` · ${h.participants} участн.`}
                        </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                        {isOrganizer ? (
                            <>
                                <div style={{ fontSize: 12, color: 'var(--muted)' }}>🏆 победитель</div>

                                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, color: 'var(--accent3)' }}>
                                    {h.winner_name} — {h.winner_score}
                                </div>
                            </>
                        ) : (
                            <>
                                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, color: 'var(--accent3)' }}>
                                    {h.score} очков
                                </div>

                                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                                    {h.rank} из {h.total_participants}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            ))}
        </>
    );
}
