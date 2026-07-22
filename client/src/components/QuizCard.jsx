const GRADIENTS = [
    'linear-gradient(90deg, var(--accent), #b59eff)',
    'linear-gradient(90deg, var(--accent2), #ff9eb5)',
    'linear-gradient(90deg, var(--accent3), #7fffcc)'
];

export default function QuizCard({ quiz, index, onEdit, onStart, onDelete }) {
    const accent = GRADIENTS[index % GRADIENTS.length];
    return (
        <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 3,
                    background: accent
                }}
            />

            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>{quiz.title}</div>

            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16 }}>
                {quiz.questionCount} {quiz.questionCount === 1 ? 'вопрос' : 'вопросов'}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button onClick={onEdit} className="btn btn-secondary btn-sm">
                    Редактировать
                </button>
                {quiz.questionCount > 0 && (
                    <button onClick={onStart} className="btn btn-success btn-sm">
                        ▶ Запустить
                    </button>
                )}

                <button onClick={onDelete} className="btn btn-danger btn-sm">
                    Удалить
                </button>
            </div>
        </div>
    );
}
