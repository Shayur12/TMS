import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import './LoginPage.css';

export default function LoginPage() {
    const { login } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!username.trim()) {
            setError('Username is required');
            return;
        }
        if (!password) {
            setError('Password is required');
            return;
        }

        setIsLoading(true);

        const result = await login(username, password);

        if (!result.success) {
            setError(result.error);
            setIsLoading(false);
        }
        // If successful, AuthContext will update and parent will redirect
    };

    return (
        <div className="login-container">
            {/* Animated background */}
            <div className="login-bg">
                <div className="bg-gradient"></div>
                <div className="bg-particles">
                    {[...Array(20)].map((_, i) => (
                        <div key={i} className="particle" style={{
                            '--delay': `${Math.random() * 5}s`,
                            '--x': `${Math.random() * 100}%`,
                            '--duration': `${15 + Math.random() * 10}s`
                        }}></div>
                    ))}
                </div>
            </div>

            {/* Login card */}
            <div className="login-card">
                <div className="login-header">
                    {/* Ship icon */}
                    <div className="login-icon">
                        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M32 8L44 24H20L32 8Z" fill="url(#shipGrad1)" />
                            <path d="M12 28H52L48 48H16L12 28Z" fill="url(#shipGrad2)" />
                            <path d="M8 52H56L54 56H10L8 52Z" fill="url(#shipGrad3)" />
                            <rect x="28" y="16" width="8" height="12" rx="1" fill="white" fillOpacity="0.3" />
                            <defs>
                                <linearGradient id="shipGrad1" x1="32" y1="8" x2="32" y2="24" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#10B981" />
                                    <stop offset="1" stopColor="#059669" />
                                </linearGradient>
                                <linearGradient id="shipGrad2" x1="32" y1="28" x2="32" y2="48" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#34D399" />
                                    <stop offset="1" stopColor="#10B981" />
                                </linearGradient>
                                <linearGradient id="shipGrad3" x1="32" y1="52" x2="32" y2="56" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#6EE7B7" />
                                    <stop offset="1" stopColor="#34D399" />
                                </linearGradient>
                            </defs>
                        </svg>
                    </div>

                    <h1 className="login-title">
                        <span className="brand-ship">Ship</span>
                        <span className="brand-happens">Happens</span>
                    </h1>
                    <p className="login-subtitle">Transport Management System</p>
                </div>

                <form onSubmit={handleSubmit} className="login-form">
                    {error && (
                        <div className="login-error">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="12" y1="8" x2="12" y2="12"></line>
                                <line x1="12" y1="16" x2="12.01" y2="16"></line>
                            </svg>
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="login-field">
                        <label htmlFor="username">Username or Email</label>
                        <div className="input-wrapper">
                            <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter your username"
                                autoComplete="username"
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="login-field">
                        <label htmlFor="password">Password</label>
                        <div className="input-wrapper">
                            <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                tabIndex={-1}
                            >
                                {showPassword ? (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                        <line x1="1" y1="1" x2="23" y2="23"></line>
                                    </svg>
                                ) : (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className={`login-button ${isLoading ? 'loading' : ''}`}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <span className="spinner"></span>
                                <span>Signing in...</span>
                            </>
                        ) : (
                            <>
                                <span>Sign In</span>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <line x1="5" y1="12" x2="19" y2="12"></line>
                                    <polyline points="12 5 19 12 12 19"></polyline>
                                </svg>
                            </>
                        )}
                    </button>
                </form>

                <div className="login-footer">
                    <p>Default credentials: <strong>admin</strong> / <strong>admin123</strong></p>
                </div>
            </div>

            {/* Version info */}
            <div className="login-version">
                TMS v1.0.0 &copy; {new Date().getFullYear()}
            </div>
        </div>
    );
}
