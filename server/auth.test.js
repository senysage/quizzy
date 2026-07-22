process.env.JWT_SECRET = 'test-secret-for-jest';

const { createToken, authMiddleware } = require('./auth');
const jwt = require('jsonwebtoken');

describe('createToken — выдача JWT-токена', () => {
    test('создаёт токен, который затем успешно проверяется тем же секретом', () => {
        const user = { id: 1, email: 'a@b.c', name: 'Аня', role: 'organizer' };

        const token = createToken(user);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        expect(decoded.id).toBe(1);
        expect(decoded.role).toBe('organizer');
    });

    test('не кладёт пароль пользователя внутрь токена', () => {
        const user = { id: 1, email: 'a@b.c', name: 'Аня', role: 'organizer', password: 'секрет123' };

        const decoded = jwt.verify(createToken(user), process.env.JWT_SECRET);

        expect(decoded.password).toBeUndefined();
    });
});

function makeFakeRes() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
}

describe('authMiddleware — охрана защищённых маршрутов', () => {
    test('пропускает запрос с валидным токеном и кладёт пользователя в req.user', () => {
        const token = createToken({ id: 7, email: 'x@y.z', name: 'Ник', role: 'participant' });
        const req = { headers: { authorization: `Bearer ${token}` } };
        const res = makeFakeRes();
        let nextCalled = false;

        authMiddleware(req, res, () => {
            nextCalled = true;
        });

        expect(nextCalled).toBe(true);
        expect(req.user.id).toBe(7);
    });

    test('отклоняет запрос без токена с кодом 401', () => {
        const req = { headers: {} };
        const res = makeFakeRes();
        let nextCalled = false;

        authMiddleware(req, res, () => {
            nextCalled = true;
        });

        expect(nextCalled).toBe(false);
        expect(res.statusCode).toBe(401);
    });

    test('отклоняет запрос с поддельным токеном с кодом 401', () => {
        const req = { headers: { authorization: 'Bearer поддельный.токен' } };
        const res = makeFakeRes();
        let nextCalled = false;

        authMiddleware(req, res, () => {
            nextCalled = true;
        });

        expect(nextCalled).toBe(false);
        expect(res.statusCode).toBe(401);
    });
});
