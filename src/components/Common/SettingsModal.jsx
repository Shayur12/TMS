import React, { useState } from 'react';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';

export default function SettingsModal({ isOpen, onClose }) {
    const { user, updateUserProfile, changePassword } = useAuth();
    const [activeTab, setActiveTab] = useState('profile');
    const [profileData, setProfileData] = useState({
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        email: user?.email || ''
    });
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [message, setMessage] = useState({ type: '', text: '' });
    const [isLoading, setIsLoading] = useState(false);

    if (!isOpen) return null;

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });
        setIsLoading(true);

        const result = await updateUserProfile(profileData);

        if (result.success) {
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } else {
            setMessage({ type: 'error', text: result.error });
        }

        setIsLoading(false);
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (passwordData.newPassword.length < 6) {
            setMessage({ type: 'error', text: 'New password must be at least 6 characters' });
            return;
        }

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match' });
            return;
        }

        setIsLoading(true);

        const result = await changePassword(passwordData.currentPassword, passwordData.newPassword);

        if (result.success) {
            setMessage({ type: 'success', text: 'Password changed successfully!' });
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } else {
            setMessage({ type: 'error', text: result.error });
        }

        setIsLoading(false);
    };

    const getInitials = () => {
        return `${(user?.firstName || '?')[0]}${(user?.lastName || '?')[0]}`.toUpperCase();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div
                className="modal-content"
                onClick={e => e.stopPropagation()}
                style={{ maxWidth: '600px', width: '90%' }}
            >
                <div className="modal-header">
                    <h2>Settings</h2>
                    <button className="modal-close" onClick={onClose}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                {/* Tabs */}
                <div style={{
                    display: 'flex',
                    gap: '0.5rem',
                    padding: '0 1.5rem',
                    borderBottom: '1px solid var(--color-border)',
                    marginBottom: '1.5rem'
                }}>
                    <button
                        className={`btn btn-ghost ${activeTab === 'profile' ? 'btn-active' : ''}`}
                        onClick={() => { setActiveTab('profile'); setMessage({ type: '', text: '' }); }}
                        style={{
                            borderRadius: '8px 8px 0 0',
                            borderBottom: activeTab === 'profile' ? '2px solid var(--color-primary)' : 'none'
                        }}
                    >
                        Profile
                    </button>
                    <button
                        className={`btn btn-ghost ${activeTab === 'password' ? 'btn-active' : ''}`}
                        onClick={() => { setActiveTab('password'); setMessage({ type: '', text: '' }); }}
                        style={{
                            borderRadius: '8px 8px 0 0',
                            borderBottom: activeTab === 'password' ? '2px solid var(--color-primary)' : 'none'
                        }}
                    >
                        Password
                    </button>
                </div>

                <div className="modal-body" style={{ padding: '0 1.5rem 1.5rem' }}>
                    {message.text && (
                        <div style={{
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            marginBottom: '1rem',
                            background: message.type === 'success'
                                ? 'hsla(158, 70%, 50%, 0.1)'
                                : 'hsla(0, 70%, 50%, 0.1)',
                            border: `1px solid ${message.type === 'success'
                                ? 'hsla(158, 70%, 50%, 0.3)'
                                : 'hsla(0, 70%, 50%, 0.3)'}`,
                            color: message.type === 'success'
                                ? 'hsl(158, 70%, 50%)'
                                : 'hsl(0, 70%, 60%)'
                        }}>
                            {message.text}
                        </div>
                    )}

                    {activeTab === 'profile' && (
                        <form onSubmit={handleProfileSubmit}>
                            {/* User Avatar and Info */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '1.5rem',
                                marginBottom: '2rem',
                                padding: '1.5rem',
                                background: 'var(--color-bg-tertiary)',
                                borderRadius: '12px'
                            }}>
                                <div style={{
                                    width: '80px',
                                    height: '80px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    fontWeight: '700',
                                    fontSize: '1.5rem'
                                }}>
                                    {getInitials()}
                                </div>
                                <div>
                                    <h3 style={{ margin: '0 0 0.25rem' }}>{user?.firstName} {user?.lastName}</h3>
                                    <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>@{user?.username}</p>
                                    <span className={`badge ${user?.role === 'admin' ? 'badge-danger' : 'badge-info'}`} style={{ marginTop: '0.5rem' }}>
                                        {ROLE_LABELS[user?.role] || user?.role}
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="form-label">First Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={profileData.firstName}
                                        onChange={e => setProfileData({ ...profileData, firstName: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Last Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={profileData.lastName}
                                        onChange={e => setProfileData({ ...profileData, lastName: e.target.value })}
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="form-label">Email</label>
                                    <input
                                        type="email"
                                        className="form-input"
                                        value={profileData.email}
                                        onChange={e => setProfileData({ ...profileData, email: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                                    {isLoading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeTab === 'password' && (
                        <form onSubmit={handlePasswordSubmit}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div>
                                    <label className="form-label">Current Password</label>
                                    <input
                                        type="password"
                                        className="form-input"
                                        value={passwordData.currentPassword}
                                        onChange={e => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                        placeholder="Enter current password"
                                    />
                                </div>
                                <div>
                                    <label className="form-label">New Password</label>
                                    <input
                                        type="password"
                                        className="form-input"
                                        value={passwordData.newPassword}
                                        onChange={e => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                        placeholder="Min. 6 characters"
                                    />
                                </div>
                                <div>
                                    <label className="form-label">Confirm New Password</label>
                                    <input
                                        type="password"
                                        className="form-input"
                                        value={passwordData.confirmPassword}
                                        onChange={e => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                        placeholder="Repeat new password"
                                    />
                                </div>
                            </div>

                            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                                    {isLoading ? 'Changing...' : 'Change Password'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
