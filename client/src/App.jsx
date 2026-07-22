import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import Join from './pages/Join';
import HostGame from './pages/HostGame';
import PlayGame from './pages/PlayGame';

export default function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const saved = localStorage.getItem('user');

        if (saved) setUser(JSON.parse(saved));

        setLoading(false);
    }, []);

    if (loading) return null;

    function handleLogin(userData, token) {
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('token', token);
    }

    function handleLogout() {
        setUser(null);

        localStorage.removeItem('user');
        localStorage.removeItem('token');

        navigate('/');
    }

    return (
        <>
            <nav className="app-nav">
                <Link to={user ? (user.role === 'organizer' ? '/dashboard' : '/join') : '/'} className="app-logo">
                    Quizzy
                </Link>

                <div className="nav-user">
                    {user ? (
                        <>
                            {user.role !== 'organizer' && (<Link to="/join" className="btn btn-ghost btn-sm">Войти в квиз</Link>)}

                            <span className="text-muted">{user.name}</span>
                            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Выйти</button>
                        </>
                    ) : (
                        <>
                            <Link to="/join" className="btn btn-ghost btn-sm">Войти в квиз</Link>
                            <Link to="/auth" className="btn btn-primary btn-sm">Вход</Link>
                        </>
                    )}
                </div>
            </nav>

            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/auth" element={<Auth onLogin={handleLogin} />} />
                <Route path="/dashboard" element={<Dashboard user={user} />} />
                <Route path="/editor/:id" element={<Editor user={user} />} />
                <Route path="/join" element={<Join />} />
                <Route path="/host/:quizId" element={<HostGame />} />
                <Route path="/play" element={<PlayGame />} />
            </Routes>
        </>
    );
}
