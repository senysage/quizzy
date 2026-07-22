const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;

function createToken(user) {
    return jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, SECRET, { expiresIn: '7d' });
}

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ error: 'Нет токена' });
    }

    const token = authHeader.replace('Bearer ', '');

    try {
        req.user = jwt.verify(token, SECRET);
        next();
    } catch (e) {
        return res.status(401).json({ error: 'Неверный токен' });
    }
}

module.exports = { createToken, authMiddleware };
