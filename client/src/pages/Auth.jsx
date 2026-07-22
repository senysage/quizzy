import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function Auth({ onLogin }) {
    const [mode, setMode] = useState('login');
    const [role, setRole] = useState('participant');
    const [form, setForm] = useState({ email: '', password: '', name: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    function update(field, value) {
        setForm({ ...form, [field]: value });
    }

    async function submit(e) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const path = mode === 'register' ? '/api/register' : '/api/login';
            const body = mode === 'register' ? { ...form, role } : { email: form.email, password: form.password };
            const data = await api(path, { method: 'POST', body: JSON.stringify(body) });
            onLogin(data.user, data.token);

            navigate('/dashboard');
        } catch (err) {
            setError(err.message);
        }

        setLoading(false);
    }

    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 'calc(100vh - 80px)',
                padding: 24
            }}
        >
            <div className="card" style={{ width: '100%', maxWidth: 400 }}>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <div style={{ fontSize: 36, marginBottom: 8 }}>✨</div>
                    <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 20 }}>Quizzy</div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        background: 'var(--surface2)',
                        borderRadius: 10,
                        padding: 4,
                        marginBottom: 24
                    }}
                >
                    <button
                        type="button"
                        onClick={() => setMode('login')}
                        className="btn"
                        style={{
                            flex: 1,
                            padding: '9px',
                            fontSize: 13,
                            background: mode === 'login' ? 'var(--surface)' : 'transparent',
                            color: mode === 'login' ? 'var(--text)' : 'var(--muted)',
                            borderRadius: 8,
                            boxShadow: 'none'
                        }}
                    >
                        Вход
                    </button>

                    <button
                        type="button"
                        onClick={() => setMode('register')}
                        className="btn"
                        style={{
                            flex: 1,
                            padding: '9px',
                            fontSize: 13,
                            background: mode === 'register' ? 'var(--surface)' : 'transparent',
                            color: mode === 'register' ? 'var(--text)' : 'var(--muted)',
                            borderRadius: 8,
                            boxShadow: 'none'
                        }}
                    >
                        Регистрация
                    </button>
                </div>

                {error && <div className="error-msg">{error}</div>}

                <form onSubmit={submit}>
                    {mode === 'register' && (
                        <>
                            <div className="mb-16">
                                <label className="label">Кто вы?</label>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button
                                        type="button"
                                        onClick={() => setRole('participant')}
                                        style={{
                                            flex: 1,
                                            padding: '14px 8px',
                                            border: `1.5px solid ${role === 'participant' ? 'var(--accent)' : 'var(--border)'}`,
                                            borderRadius: 12,
                                            background: role === 'participant' ? 'rgba(124,92,252,0.1)' : 'var(--surface2)',
                                            color: role === 'participant' ? 'var(--text)' : 'var(--muted)',
                                            fontSize: 12,
                                            fontFamily: 'var(--font-body)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: 6
                                        }}
                                    >
                                        <span style={{ fontSize: 22 }}>🎓</span>
                                        Участник
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setRole('organizer')}
                                        style={{
                                            flex: 1,
                                            padding: '14px 8px',
                                            border: `1.5px solid ${role === 'organizer' ? 'var(--accent)' : 'var(--border)'}`,
                                            borderRadius: 12,
                                            background: role === 'organizer' ? 'rgba(124,92,252,0.1)' : 'var(--surface2)',
                                            color: role === 'organizer' ? 'var(--text)' : 'var(--muted)',
                                            fontSize: 12,
                                            fontFamily: 'var(--font-body)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: 6
                                        }}
                                    >
                                        <span style={{ fontSize: 22 }}>🎤</span>
                                        Организатор
                                    </button>
                                </div>
                            </div>

                            <div className="mb-16">
                                <label className="label">Имя</label>
                                <input
                                    className="input"
                                    placeholder="Как вас называть?"
                                    value={form.name}
                                    onChange={(e) => update('name', e.target.value)}
                                    required
                                />
                            </div>
                        </>
                    )}

                    <div className="mb-16">
                        <label className="label">Email</label>
                        <input
                            className="input"
                            type="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={(e) => update('email', e.target.value)}
                            required
                        />
                    </div>

                    <div className="mb-16">
                        <label className="label">Пароль</label>
                        <input
                            className="input"
                            type="password"
                            placeholder="••••••••"
                            value={form.password}
                            onChange={(e) => update('password', e.target.value)}
                            required
                            minLength={6}
                        />
                    </div>

                    <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                        {loading ? 'Подождите...' : mode === 'register' ? 'Создать аккаунт →' : 'Войти →'}
                    </button>
                </form>
            </div>
        </div>
    );
}
