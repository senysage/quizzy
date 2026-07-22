import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import ImageUpload from '../components/ImageUpload';

const EMPTY_QUESTION = {
    text: '',
    type: 'single',
    options: ['', '', '', ''],
    correct_answers: [],
    time_limit: 30,
    points: 200
};

const CATEGORIES = [
    { value: 'general', label: '🎯 Общие знания' },
    { value: 'history', label: '📜 История' },
    { value: 'science', label: '🔬 Наука' },
    { value: 'tech', label: '💻 IT и технологии' },
    { value: 'sport', label: '⚽ Спорт' },
    { value: 'entertainment', label: '🎬 Развлечения' },
    { value: 'art', label: '🎨 Искусство' },
    { value: 'other', label: '✨ Другое' }
];

export default function Editor({ user }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [activeIdx, setActiveIdx] = useState(0);
    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');

    useEffect(() => {
        if (!user) {
            navigate('/auth');
            return;
        }

        loadQuiz();
    }, [id, user]);

    async function loadQuiz() {
        const data = await api(`/api/quizzes/${id}`);

        setQuiz({
            title: data.title,
            description: data.description,
            category: data.category || 'general'
        });

        setQuestions(data.questions.length > 0 ? data.questions : [{ ...EMPTY_QUESTION }]);
    }

    function updateQuestion(idx, changes) {
        setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...changes } : q)));
    }

    function updateOption(qIdx, optIdx, value) {
        setQuestions((prev) =>
            prev.map((q, i) => {
                if (i !== qIdx) return q;

                const newOptions = [...q.options];
                newOptions[optIdx] = value;

                return { ...q, options: newOptions };
            })
        );
    }

    function toggleCorrect(qIdx, optIdx) {
        setQuestions((prev) =>
            prev.map((q, i) => {
                if (i !== qIdx) return q;

                let newCorrect;

                if (q.type === 'single') {
                    newCorrect = [optIdx];
                } else {
                    newCorrect = q.correct_answers.includes(optIdx)
                        ? q.correct_answers.filter((x) => x !== optIdx)
                        : [...q.correct_answers, optIdx];
                }

                return { ...q, correct_answers: newCorrect };
            })
        );
    }

    function addQuestion() {
        setQuestions([...questions, { ...EMPTY_QUESTION }]);
        setActiveIdx(questions.length);
    }

    function deleteQuestion(idx) {
        if (questions.length === 1) return;
        if (!confirm('Удалить вопрос?')) return;

        const newQ = questions.filter((_, i) => i !== idx);

        setQuestions(newQ);

        if (activeIdx >= newQ.length) setActiveIdx(newQ.length - 1);
    }

    async function save() {
        setSaving(true);

        try {
            await api(`/api/quizzes/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ ...quiz, questions })
            });

            setSavedMsg(true);
            setTimeout(() => setSavedMsg(''), 2000);
        } catch (e) {
            alert('Ошибка: ' + e.message);
        }

        setSaving(false);
    }

    async function startGame() {
        if (questions.some((q) => !q.text || q.correct_answers.length === 0)) {
            alert('Заполните все вопросы и отметьте правильные ответы');
            return;
        }

        await save();
        navigate(`/host/${id}`);
    }

    if (!quiz) return <div className="container">Загрузка...</div>;

    const q = questions[activeIdx];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', minHeight: 'calc(100vh - 80px)' }}>
            <div style={{ borderRight: '1px solid var(--border)', padding: '20px 0', overflowY: 'auto' }}>
                <div style={{ padding: '0 16px', marginBottom: 16 }}>
                    <input
                        className="input"
                        value={quiz.title}
                        onChange={(e) =>
                            setQuiz({ ...quiz, title: e.target.value })}
                        placeholder="Название квиза"
                        style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 16 }}
                    />

                    <select
                        className="input"
                        value={quiz.category}
                        onChange={(e) => setQuiz({ ...quiz, category: e.target.value })}
                        style={{ marginTop: 8, fontSize: 13 }}
                    >
                        {CATEGORIES.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
                    </select>
                </div>

                <div
                    style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--muted)',
                        letterSpacing: 1,
                        textTransform: 'uppercase',
                        padding: '0 16px 12px'
                    }}
                >
                    Вопросы
                </div>

                {questions.map((qu, i) => (
                    <div
                        key={i}
                        onClick={() => setActiveIdx(i)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 16px',
                            cursor: 'pointer',
                            background: activeIdx === i ? 'rgba(124,92,252,0.08)' : 'transparent',
                            borderLeft: `2px solid ${activeIdx === i ? 'var(--accent)' : 'transparent'}`
                        }}
                    >
                        <div
                            style={{
                                width: 26,
                                height: 26,
                                borderRadius: 6,
                                flexShrink: 0,
                                background: activeIdx === i ? 'var(--accent)' : 'var(--surface2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 12,
                                fontWeight: 700
                            }}
                        >
                            {i + 1}
                        </div>

                        <div
                            style={{
                                fontSize: 12,
                                color: 'var(--muted)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                            }}
                        >
                            {qu.text || 'Новый вопрос'}
                        </div>
                    </div>
                ))}

                <button
                    onClick={addQuestion}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 16px',
                        width: '100%',
                        marginTop: 8,
                        border: 'none',
                        background: 'none',
                        color: 'var(--accent)',
                        fontSize: 14,
                        cursor: 'pointer'
                    }}
                >
                    ＋ Добавить вопрос
                </button>
            </div>

            <div style={{ padding: 28, overflowY: 'auto' }}>
                <div className="flex-between mb-24">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 20 }}>
                            Редактор квиза
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm">
                            Назад в кабинет
                        </button>

                        <button
                            onClick={save}
                            disabled={saving || savedMsg}
                            className="btn btn-secondary btn-sm"
                            style={{
                                minWidth: 130,
                                transition: 'all .25s',
                                borderColor: savedMsg ? 'var(--accent3)' : undefined,
                                color: savedMsg ? 'var(--accent3)' : undefined,
                                background: savedMsg ? 'rgba(92, 244, 168, 0.08)' : undefined
                            }}
                        >
                            {saving ? 'Сохранение...' : savedMsg ? '✓ Сохранено' : 'Сохранить'}
                        </button>

                        <button onClick={startGame} className="btn btn-success btn-sm">▶ Запустить</button>
                    </div>
                </div>

                <div className="card mb-16">
                    <div
                        style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--muted)',
                            letterSpacing: 1,
                            textTransform: 'uppercase',
                            marginBottom: 10
                        }}
                    >
                        Тип вопроса
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                        {[
                            { value: 'single', label: 'Одиночный выбор' },
                            { value: 'multiple', label: 'Множественный выбор' }
                        ].map((t) => (
                            <button
                                key={t.value}
                                onClick={() => updateQuestion(activeIdx, { type: t.value, correct_answers: [] })}
                                style={{
                                    fontSize: 14,
                                    fontWeight: 500,
                                    padding: '6px 16px',
                                    borderRadius: 8,
                                    border: `1px solid ${q.type === t.value ? 'var(--accent)' : 'var(--border)'}`,
                                    background: q.type === t.value ? 'rgba(124,92,252,0.1)' : 'var(--surface2)',
                                    color: q.type === t.value ? 'var(--accent)' : 'var(--muted)',
                                    cursor: 'pointer'
                                }}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div
                        style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--muted)',
                            letterSpacing: 1,
                            textTransform: 'uppercase',
                            marginBottom: 10
                        }}
                    >
                        Текст вопроса
                    </div>

                    <input
                        className="input mb-16"
                        placeholder="Например: Какая столица России?"
                        value={q.text}
                        onChange={(e) => updateQuestion(activeIdx, { text: e.target.value })}
                        style={{ fontSize: 16 }}
                    />

                    <div style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--muted)',
                        letterSpacing: 1,
                        textTransform: 'uppercase',
                        marginBottom: 10 }}
                    >
                        Изображение (необязательно)
                    </div>

                    <ImageUpload
                        value={q.image_url}
                        onChange={(url) => updateQuestion(activeIdx, { image_url: url })}
                    />

                    <div className="flex-between" style={{ marginBottom: 10 }}>
                        <div
                            style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: 'var(--muted)',
                                letterSpacing: 1,
                                textTransform: 'uppercase'
                            }}
                        >
                            Варианты ответов
                        </div>

                        <div style={{
                            fontSize: 12,
                            color: 'var(--muted)'
                        }}
                        >
                            Клик по кружку — правильный ответ
                        </div>
                    </div>

                    {q.options.map((opt, i) => {
                        const isCorrect = q.correct_answers.includes(i);
                        return (
                            <div
                                key={i}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                    background: 'var(--surface2)',
                                    border: `1px solid ${isCorrect ? 'var(--accent3)' : 'var(--border)'}`,
                                    borderRadius: 10,
                                    padding: '10px 14px',
                                    marginBottom: 8,
                                    ...(isCorrect && { background: 'rgba(92,244,168,0.07)' })
                                }}
                            >
                                <div
                                    onClick={() => toggleCorrect(activeIdx, i)}
                                    style={{
                                        width: 18,
                                        height: 18,
                                        borderRadius: '50%',
                                        border: `2px solid ${isCorrect ? 'var(--accent3)' : 'var(--border)'}`,
                                        background: isCorrect ? 'var(--accent3)' : 'transparent',
                                        flexShrink: 0,
                                        cursor: 'pointer'
                                    }}
                                />

                                <input
                                    value={opt}
                                    onChange={(e) => updateOption(activeIdx, i, e.target.value)}
                                    placeholder={`Вариант ${i + 1}`}
                                    style={{
                                        flex: 1,
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--text)',
                                        fontSize: 14,
                                        outline: 'none'
                                    }}
                                />

                                {isCorrect && (
                                    <span style={{ fontSize: 12, color: 'var(--accent3)', fontWeight: 600 }}>
                                        ✓ Правильный
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="card mb-16">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <label className="label">Время на ответ (секунд)</label>

                            <select
                                className="input"
                                value={q.time_limit}
                                onChange={(e) =>
                                    updateQuestion(activeIdx, { time_limit: parseInt(e.target.value) })}
                            >
                                <option value={15}>15</option>
                                <option value={30}>30</option>
                                <option value={60}>60</option>
                                <option value={90}>90</option>
                            </select>
                        </div>

                        <div>
                            <label className="label">Баллы за правильный ответ</label>

                            <select
                                className="input"
                                value={q.points}
                                onChange={(e) =>
                                    updateQuestion(activeIdx, { points: parseInt(e.target.value) })}
                            >
                                <option value={100}>100</option>
                                <option value={200}>200</option>
                                <option value={500}>500</option>
                                <option value={1000}>1000</option>
                            </select>
                        </div>
                    </div>
                </div>

                {questions.length > 1 && (
                    <button onClick={() => deleteQuestion(activeIdx)} className="btn btn-danger btn-sm">
                        Удалить вопрос
                    </button>
                )}
            </div>
        </div>
    );
}
