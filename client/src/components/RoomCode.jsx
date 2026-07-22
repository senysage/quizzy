export default function RoomCode({ code }) {
    return (
        <div
            style={{
                fontFamily: 'var(--font-head)',
                fontWeight: 900,
                fontSize: 80,
                letterSpacing: 12,
                background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                marginBottom: 24
            }}
        >
            {code}
        </div>
    );
}
