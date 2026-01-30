import React, { useState, useEffect } from 'react';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import './SettingsPage.css';

export default function SettingsPage() {
    const { user, updateUserProfile, changePassword } = useAuth();
    const { preferences, savePreferences, updatePreference, isLoading: prefsLoading } = usePreferences();
    const [activeSection, setActiveSection] = useState('profile');

    // Profile form state
    const [profileData, setProfileData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: ''
    });

    // Password form state
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [message, setMessage] = useState({ type: '', text: '' });
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (user) {
            setProfileData({
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                email: user.email || '',
                phone: user.phone || ''
            });
        }
    }, [user]);

    const getInitials = () => {
        if (!user) return '??';
        return `${(user.firstName || '?')[0]}${(user.lastName || '?')[0]}`.toUpperCase();
    };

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
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (!passwordData.currentPassword) {
            setMessage({ type: 'error', text: 'Current password is required' });
            return;
        }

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
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    };

    const handlePreferenceChange = async (key, value) => {
        const result = await updatePreference(key, value);
        if (result.success) {
            setMessage({ type: 'success', text: 'Preference saved!' });
            setTimeout(() => setMessage({ type: '', text: '' }), 2000);
        } else {
            setMessage({ type: 'error', text: result.error || 'Failed to save preference' });
        }
    };

    const handleNotificationsSave = async (e) => {
        e.preventDefault();
        setMessage({ type: 'success', text: 'Notification preferences saved!' });
        setTimeout(() => setMessage({ type: '', text: '' }), 2000);
    };

    const sections = [
        { id: 'profile', label: 'Profile', icon: 'user' },
        { id: 'security', label: 'Security', icon: 'lock' },
        { id: 'preferences', label: 'Preferences', icon: 'settings' },
        { id: 'notifications', label: 'Notifications', icon: 'bell' }
    ];

    const renderIcon = (iconName) => {
        const icons = {
            user: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
            ),
            lock: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
            ),
            settings: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
                </svg>
            ),
            bell: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
            )
        };
        return icons[iconName] || null;
    };

    if (prefsLoading) {
        return (
            <div className="settings-page">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
                    <p>Loading preferences...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="settings-page">
            <div className="settings-header">
                <h1>Settings</h1>
                <p>Manage your account settings and preferences</p>
            </div>

            <div className="settings-container">
                {/* Sidebar Navigation */}
                <aside className="settings-sidebar">
                    <nav className="settings-nav">
                        {sections.map(section => (
                            <button
                                key={section.id}
                                className={`settings-nav-item ${activeSection === section.id ? 'active' : ''}`}
                                onClick={() => { setActiveSection(section.id); setMessage({ type: '', text: '' }); }}
                            >
                                {renderIcon(section.icon)}
                                <span>{section.label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* User Card */}
                    <div className="settings-user-card">
                        <div className="user-avatar-large">
                            {getInitials()}
                        </div>
                        <div className="user-info">
                            <h3>{user?.firstName} {user?.lastName}</h3>
                            <p>@{user?.username}</p>
                            <span className={`role-badge role-${user?.role}`}>
                                {ROLE_LABELS[user?.role] || user?.role}
                            </span>
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="settings-content">
                    {/* Message Toast */}
                    {message.text && (
                        <div className={`settings-message ${message.type}`}>
                            {message.type === 'success' ? (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                                </svg>
                            ) : (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <line x1="12" y1="8" x2="12" y2="12"></line>
                                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                </svg>
                            )}
                            <span>{message.text}</span>
                        </div>
                    )}

                    {/* Profile Section */}
                    {activeSection === 'profile' && (
                        <div className="settings-section">
                            <div className="section-header">
                                <h2>Profile Information</h2>
                                <p>Update your personal details and contact information</p>
                            </div>

                            <form onSubmit={handleProfileSubmit} className="settings-form">
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>First Name</label>
                                        <input
                                            type="text"
                                            value={profileData.firstName}
                                            onChange={e => setProfileData({ ...profileData, firstName: e.target.value })}
                                            placeholder="Enter first name"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Last Name</label>
                                        <input
                                            type="text"
                                            value={profileData.lastName}
                                            onChange={e => setProfileData({ ...profileData, lastName: e.target.value })}
                                            placeholder="Enter last name"
                                        />
                                    </div>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Email Address</label>
                                        <input
                                            type="email"
                                            value={profileData.email}
                                            onChange={e => setProfileData({ ...profileData, email: e.target.value })}
                                            placeholder="Enter email address"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Phone Number</label>
                                        <input
                                            type="tel"
                                            value={profileData.phone}
                                            onChange={e => setProfileData({ ...profileData, phone: e.target.value })}
                                            placeholder="Enter phone number"
                                        />
                                    </div>
                                </div>

                                <div className="form-group readonly">
                                    <label>Username</label>
                                    <input type="text" value={user?.username || ''} disabled />
                                    <span className="readonly-hint">Username cannot be changed</span>
                                </div>

                                <div className="form-group readonly">
                                    <label>Role</label>
                                    <input type="text" value={ROLE_LABELS[user?.role] || user?.role} disabled />
                                    <span className="readonly-hint">Contact administrator to change role</span>
                                </div>

                                <div className="form-actions">
                                    <button type="submit" className="btn-primary" disabled={isLoading}>
                                        {isLoading ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Security Section */}
                    {activeSection === 'security' && (
                        <div className="settings-section">
                            <div className="section-header">
                                <h2>Security Settings</h2>
                                <p>Manage your password and account security</p>
                            </div>

                            <form onSubmit={handlePasswordSubmit} className="settings-form">
                                <div className="form-group">
                                    <label>Current Password</label>
                                    <input
                                        type="password"
                                        value={passwordData.currentPassword}
                                        onChange={e => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                        placeholder="Enter current password"
                                    />
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label>New Password</label>
                                        <input
                                            type="password"
                                            value={passwordData.newPassword}
                                            onChange={e => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                            placeholder="Min. 6 characters"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Confirm New Password</label>
                                        <input
                                            type="password"
                                            value={passwordData.confirmPassword}
                                            onChange={e => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                            placeholder="Repeat new password"
                                        />
                                    </div>
                                </div>

                                <div className="password-requirements">
                                    <h4>Password Requirements:</h4>
                                    <ul>
                                        <li className={passwordData.newPassword.length >= 6 ? 'met' : ''}>
                                            At least 6 characters
                                        </li>
                                        <li className={passwordData.newPassword === passwordData.confirmPassword && passwordData.newPassword ? 'met' : ''}>
                                            Passwords match
                                        </li>
                                    </ul>
                                </div>

                                <div className="form-actions">
                                    <button type="submit" className="btn-primary" disabled={isLoading}>
                                        {isLoading ? 'Changing...' : 'Change Password'}
                                    </button>
                                </div>
                            </form>

                            <div className="security-info">
                                <h3>Session Information</h3>
                                <div className="info-grid">
                                    <div className="info-item">
                                        <span className="info-label">Last Login</span>
                                        <span className="info-value">
                                            {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Current session'}
                                        </span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Account Created</span>
                                        <span className="info-value">
                                            {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Preferences Section */}
                    {activeSection === 'preferences' && (
                        <div className="settings-section">
                            <div className="section-header">
                                <h2>App Preferences</h2>
                                <p>Customize your application experience</p>
                            </div>

                            <div className="settings-form">
                                <div className="preference-group">
                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>Dark Mode</h4>
                                            <p>Use dark theme for the interface</p>
                                        </div>
                                        <label className="toggle-switch">
                                            <input
                                                type="checkbox"
                                                checked={preferences.darkMode}
                                                onChange={e => handlePreferenceChange('darkMode', e.target.checked)}
                                            />
                                            <span className="toggle-slider"></span>
                                        </label>
                                    </div>

                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>Compact View</h4>
                                            <p>Reduce spacing for more content on screen</p>
                                        </div>
                                        <label className="toggle-switch">
                                            <input
                                                type="checkbox"
                                                checked={preferences.compactView}
                                                onChange={e => handlePreferenceChange('compactView', e.target.checked)}
                                            />
                                            <span className="toggle-slider"></span>
                                        </label>
                                    </div>

                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>Auto Logout</h4>
                                            <p>Automatically log out after inactivity</p>
                                        </div>
                                        <select
                                            value={preferences.autoLogout}
                                            onChange={e => handlePreferenceChange('autoLogout', parseInt(e.target.value))}
                                            className="preference-select"
                                        >
                                            <option value={15}>15 minutes</option>
                                            <option value={30}>30 minutes</option>
                                            <option value={60}>1 hour</option>
                                            <option value={0}>Never</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="preference-note">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="12" cy="12" r="10"></circle>
                                        <line x1="12" y1="16" x2="12" y2="12"></line>
                                        <line x1="12" y1="8" x2="12.01" y2="8"></line>
                                    </svg>
                                    <span>Preferences are saved automatically and will persist across sessions.</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Notifications Section */}
                    {activeSection === 'notifications' && (
                        <div className="settings-section">
                            <div className="section-header">
                                <h2>Notification Settings</h2>
                                <p>Control how you receive notifications</p>
                            </div>

                            <form className="settings-form" onSubmit={handleNotificationsSave}>
                                <div className="preference-group">
                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>Email Notifications</h4>
                                            <p>Receive important updates via email</p>
                                        </div>
                                        <label className="toggle-switch">
                                            <input
                                                type="checkbox"
                                                checked={preferences.emailNotifications}
                                                onChange={e => handlePreferenceChange('emailNotifications', e.target.checked)}
                                            />
                                            <span className="toggle-slider"></span>
                                        </label>
                                    </div>

                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>Invoice Alerts</h4>
                                            <p>Get notified when invoices are due or overdue</p>
                                        </div>
                                        <label className="toggle-switch">
                                            <input
                                                type="checkbox"
                                                checked={preferences.invoiceAlerts}
                                                onChange={e => handlePreferenceChange('invoiceAlerts', e.target.checked)}
                                            />
                                            <span className="toggle-slider"></span>
                                        </label>
                                    </div>

                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>Trip Updates</h4>
                                            <p>Notifications for trip status changes</p>
                                        </div>
                                        <label className="toggle-switch">
                                            <input
                                                type="checkbox"
                                                checked={preferences.tripUpdates}
                                                onChange={e => handlePreferenceChange('tripUpdates', e.target.checked)}
                                            />
                                            <span className="toggle-slider"></span>
                                        </label>
                                    </div>

                                    <div className="preference-item">
                                        <div className="preference-info">
                                            <h4>System Announcements</h4>
                                            <p>Important system updates and maintenance</p>
                                        </div>
                                        <label className="toggle-switch">
                                            <input
                                                type="checkbox"
                                                checked={preferences.systemAnnouncements}
                                                onChange={e => handlePreferenceChange('systemAnnouncements', e.target.checked)}
                                            />
                                            <span className="toggle-slider"></span>
                                        </label>
                                    </div>
                                </div>

                                <div className="preference-note">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="12" cy="12" r="10"></circle>
                                        <line x1="12" y1="16" x2="12" y2="12"></line>
                                        <line x1="12" y1="8" x2="12.01" y2="8"></line>
                                    </svg>
                                    <span>Notification preferences are saved automatically.</span>
                                </div>
                            </form>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
