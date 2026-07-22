import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Join() {
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const saved = localStorage.getItem('user');

        if (saved) {
            const u = JSON.parse(saved);
            setUser(u);
            setName(u.name);
        }
    }, []);

    function submit(e) {
        e.preventDefault();

        if (code.length < 3 || !name) return;
        sessionStorage.setItem('joinCode', code.toUpperCase());
        sessionStorage.setItem('joinName', name);
        navigate('/play');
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
            <div style={{ width: '100%', maxWidth: 380, textAlign: 'center' }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>🎮</div>
                <h1 style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 28, marginBottom: 8 }}>
                    Войти в квиз
                </h1>

                <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 32 }}>Введите код комнаты</p>

                <form onSubmit={submit}>
                    <input
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        placeholder="ABCD"
                        maxLength={6}
                        style={{
                            width: '100%',
                            background: 'var(--surface)',
                            border: '2px solid var(--border)',
                            borderRadius: 14,
                            padding: '18px 20px',
                            fontFamily: 'var(--font-head)',
                            fontSize: 26,
                            fontWeight: 700,
                            letterSpacing: 8,
                            textAlign: 'center',
                            color: 'var(--text)',
                            outline: 'none',
                            textTransform: 'uppercase',
                            marginBottom: 16
                        }}
                    />

                    {!user && (
                        <input
                            className="input mb-16"
                            placeholder="Ваше имя"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    )}

                    {user && (
                        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 16 }}>
                            Вы зайдёте как <strong style={{ color: 'var(--text)' }}>{user.name}</strong>
                        </p>
                    )}

                    <button type="submit" className="btn btn-primary btn-full" disabled={code.length < 3 || !name}>
                        Войти
                    </button>
                </form>
            </div>
        </div>
    );
}
