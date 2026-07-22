const MEDAL_COLORS = ['#e8c84a', '#9ca3a3', '#c0a060'];

export default function Leaderboard({ items, highlightName, compact = false }) {
    return (
        <div style={{ width: '100%', maxWidth: 500, margin: '0 auto' }}>
            {items.map((p, i) => {
                const isMe = highlightName && p.name === highlightName;

                return (
                    <div
                        key={i}
                        className="card flex-between"
                        style={{
                            padding: compact ? 12 : 14,
                            marginBottom: 8,
                            borderColor: isMe ? 'rgba(124,92,252,0.4)' : undefined,
                            background: isMe ? 'rgba(124,92,252,0.08)' : undefined
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div
                                style={{
                                    fontFamily: 'var(--font-head)',
                                    fontWeight: 700,
                                    fontSize: compact ? 14 : 16,
                                    width: compact ? 24 : 28,
                                    textAlign: 'center',
                                    color: i < 3 ? MEDAL_COLORS[i] : 'var(--muted)'
                                }}
                            >
                                {i + 1}
                            </div>

                            <div style={{ fontSize: compact ? 14 : 15, fontWeight: 500 }}>{p.name}</div>
                        </div>

                        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, color: 'var(--accent3)' }}>
                            {p.score}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
