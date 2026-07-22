export default function QuestionCard({ question, selectedAnswers = [], onSelect, interactive = true }) {
    return (
        <>
            <h2 style={{ fontFamily: 'var(--font-head)', fontSize: 24, textAlign: 'center', marginBottom: 32 }}>
                {question.text}
            </h2>

            {question.image_url && (
                <img
                    src={question.image_url}
                    alt="Вопрос"
                    style={{
                        maxWidth: '100%',
                        maxHeight: 300,
                        borderRadius: 12,
                        display: 'block',
                        margin: '0 auto 24px'
                    }}
                />
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, maxWidth: 600, margin: '0 auto' }}>
                {question.options.map((opt, i) => {
                    const isSelected = selectedAnswers.includes(i);

                    return (
                        <button
                            key={i}
                            onClick={() => interactive && onSelect?.(i)}
                            disabled={!interactive}
                            style={{
                                background: isSelected ? 'rgba(124,92,252,0.15)' : 'var(--surface)',
                                border: `1.5px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                                borderRadius: 14,
                                padding: '18px 20px',
                                color: 'var(--text)',
                                textAlign: 'left',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                fontSize: 15,
                                fontWeight: 500,
                                cursor: interactive ? 'pointer' : 'default'
                            }}
                        >
                            <div
                                style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: 8,
                                    background: isSelected ? 'var(--accent)' : 'var(--surface2)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    flexShrink: 0
                                }}
                            >
                                {String.fromCharCode(65 + i)}
                            </div>

                            {opt}
                        </button>
                    );
                })}
            </div>
        </>
    );
}
