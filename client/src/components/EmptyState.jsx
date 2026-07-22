export default function EmptyState({ emoji, title, subtitle, action }) {
    return (
        <div className="text-center" style={{ paddingTop: 80 }}>
            {emoji && <div style={{ fontSize: 56, marginBottom: 16 }}>{emoji}</div>}
            {title && (
                <h2 style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 22, marginBottom: 8 }}>
                    {title}
                </h2>
            )}
            {subtitle && <p style={{ color: 'var(--muted)' }}>{subtitle}</p>}
            {action && <div style={{ marginTop: 24 }}>{action}</div>}
        </div>
    );
}
