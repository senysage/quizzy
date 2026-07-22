import { useState, useRef } from 'react';
import { API_URL } from '../api';

export default function ImageUpload({ value, onChange }) {
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef(null);

    async function handleFile(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Можно загружать только изображения');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Файл слишком большой (максимум 5 МБ)');
            return;
        }

        setUploading(true);

        try {
            const formData = new FormData();

            formData.append('image', file);

            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/upload`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error || 'Ошибка загрузки');

            onChange(data.url);
        } catch (err) {
            alert('Ошибка: ' + err.message);
        }

        setUploading(false);
        e.target.value = '';
    }

    if (value) {
        return (
            <div style={{ marginBottom: 16 }}>
                <img
                    src={value}
                    alt="Вопрос"
                    style={{
                        maxWidth: '100%',
                        maxHeight: 240,
                        borderRadius: 10,
                        display: 'block',
                        marginBottom: 8
                    }}
                />

                <button
                    type="button"
                    onClick={() => onChange(null)}
                    className="btn btn-danger btn-sm"
                >
                    Удалить картинку
                </button>
            </div>
        );
    }

    return (
        <div style={{ marginBottom: 16 }}>
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFile}
                style={{ display: 'none' }}
            />

            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="btn btn-secondary btn-sm"
            >
                {uploading ? 'Загрузка...' : '📎 Прикрепить картинку'}
            </button>
        </div>
    );
}
