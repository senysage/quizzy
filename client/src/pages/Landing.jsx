import { Link } from 'react-router-dom';

export default function Landing() {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                padding: '60px 24px',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}
        >
            <div
                style={{
                    position: 'absolute',
                    top: '-100px',
                    left: '-100px',
                    width: 420,
                    height: 420,
                    background: 'var(--accent)',
                    borderRadius: '50%',
                    filter: 'blur(80px)',
                    opacity: 0.2,
                    pointerEvents: 'none'
                }}
            />

            <div
                style={{
                    position: 'absolute',
                    bottom: '-50px',
                    right: '-50px',
                    width: 320,
                    height: 320,
                    background: 'var(--accent2)',
                    borderRadius: '50%',
                    filter: 'blur(80px)',
                    opacity: 0.2,
                    pointerEvents: 'none'
                }}
            />

            <h1
                style={{
                    fontFamily: 'var(--font-head)',
                    fontWeight: 900,
                    fontSize: 'clamp(36px, 7vw, 72px)',
                    lineHeight: 1.05,
                    letterSpacing: '-2px',
                    marginBottom: 20,
                    zIndex: 1
                }}
            >
                Играйте вместе,
                <br />

                <span
                    style={{
                        background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                    }}
                >
                    прямо сейчас
                </span>
            </h1>

            <p
                style={{
                    fontSize: 17,
                    color: 'var(--muted)',
                    maxWidth: 480,
                    lineHeight: 1.65,
                    marginBottom: 40,
                    zIndex: 1
                }}
            >
                Создавайте квизы, запускайте на мероприятиях и следите за результатами в реальном
                времени
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', zIndex: 1 }}>
                <Link to="/auth" className="btn btn-primary btn-lg">
                    Начать
                </Link>

                <Link to="/join" className="btn btn-secondary btn-lg">
                    Войти по коду
                </Link>
            </div>
        </div>
    );
}
