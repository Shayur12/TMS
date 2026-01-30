import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';
import { ROLES, ROLE_LABELS } from '../../context/AuthContext';

export default function UsersList() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        firstName: '',
        lastName: '',
        role: ROLES.OPERATOR,
        isActive: true
    });

    useEffect(() => {
        loadUsers();
    }, []);

    async function loadUsers() {
        try {
            setLoading(true);
            const data = await db.users.toArray();
            setUsers(data);
        } catch (error) {
            console.error("Error loading users:", error);
        } finally {
            setLoading(false);
        }
    }

    function openAddForm() {
        setEditingId(null);
        setErrors({});
        setFormData({
            username: '',
            email: '',
            password: '',
            confirmPassword: '',
            firstName: '',
            lastName: '',
            role: ROLES.OPERATOR,
            isActive: true
        });
        setShowForm(true);
    }

    function openEditForm(user) {
        setEditingId(user.id);
        setErrors({});
        setFormData({
            ...user,
            password: '',
            confirmPassword: ''
        });
        setShowForm(true);
    }

    function validateForm() {
        const newErrors = {};

        if (!formData.username.trim()) {
            newErrors.username = 'Username is required';
        } else if (formData.username.length < 3) {
            newErrors.username = 'Username must be at least 3 characters';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Invalid email format';
        }

        if (!formData.firstName.trim()) {
            newErrors.firstName = 'First Name is required';
        }

        if (!formData.lastName.trim()) {
            newErrors.lastName = 'Last Name is required';
        }

        // Password validation for new users
        if (!editingId) {
            if (!formData.password) {
                newErrors.password = 'Password is required';
            } else if (formData.password.length < 6) {
                newErrors.password = 'Password must be at least 6 characters';
            }

            if (formData.password !== formData.confirmPassword) {
                newErrors.confirmPassword = 'Passwords do not match';
            }
        } else if (formData.password) {
            // If editing and password is provided, validate it
            if (formData.password.length < 6) {
                newErrors.password = 'Password must be at least 6 characters';
            }
            if (formData.password !== formData.confirmPassword) {
                newErrors.confirmPassword = 'Passwords do not match';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {
            const userData = {
                username: formData.username,
                email: formData.email,
                firstName: formData.firstName,
                lastName: formData.lastName,
                role: formData.role,
                isActive: formData.isActive
            };

            if (editingId) {
                // Update existing user
                if (formData.password) {
                    userData.password = formData.password;
                }
                await db.users.update(editingId, userData);
            } else {
                // Create new user
                userData.password = formData.password;
                userData.createdAt = new Date().toISOString();
                await db.users.add(userData);
            }

            setShowForm(false);
            loadUsers();
        } catch (error) {
            console.error("Error saving user:", error);
            if (error.message?.includes('uniqueness')) {
                setErrors({ username: 'Username or email already exists' });
            } else {
                alert("Failed to save user. Please try again.");
            }
        }
    }

    async function handleDelete(id) {
        const user = users.find(u => u.id === id);

        // Prevent deleting the last admin
        if (user?.role === ROLES.ADMIN) {
            const adminCount = users.filter(u => u.role === ROLES.ADMIN).length;
            if (adminCount <= 1) {
                alert('Cannot delete the last administrator account.');
                return;
            }
        }

        if (window.confirm(`Are you sure you want to delete user "${user?.username}"?`)) {
            try {
                await db.users.delete(id);
                loadUsers();
            } catch (error) {
                console.error("Error deleting user:", error);
                alert("Failed to delete user.");
            }
        }
    }

    async function toggleUserStatus(id, currentStatus) {
        try {
            await db.users.update(id, { isActive: !currentStatus });
            loadUsers();
        } catch (error) {
            console.error("Error updating user status:", error);
        }
    }

    function getInitials(firstName, lastName) {
        return `${(firstName || '?')[0]}${(lastName || '?')[0]}`.toUpperCase();
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2>Users</h2>
                <button className="btn btn-primary" onClick={openAddForm}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}>
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="8.5" cy="7" r="4"></circle>
                        <line x1="20" y1="8" x2="20" y2="14"></line>
                        <line x1="23" y1="11" x2="17" y2="11"></line>
                    </svg>
                    Add User
                </button>
            </div>

            {showForm && (
                <div className="card p-4 mb-4">
                    <h3 className="mb-4">{editingId ? 'Edit User' : 'Add User'}</h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label form-label-required">Username</label>
                            <input
                                type="text"
                                className={`form-input ${errors.username ? 'border-danger' : ''}`}
                                value={formData.username}
                                onChange={e => setFormData({ ...formData, username: e.target.value })}
                                placeholder="e.g. john.smith"
                            />
                            {errors.username && <span className="text-danger text-sm">{errors.username}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Email</label>
                            <input
                                type="email"
                                className={`form-input ${errors.email ? 'border-danger' : ''}`}
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                placeholder="e.g. john@company.com"
                            />
                            {errors.email && <span className="text-danger text-sm">{errors.email}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">First Name</label>
                            <input
                                type="text"
                                className={`form-input ${errors.firstName ? 'border-danger' : ''}`}
                                value={formData.firstName}
                                onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                                placeholder="e.g. John"
                            />
                            {errors.firstName && <span className="text-danger text-sm">{errors.firstName}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Last Name</label>
                            <input
                                type="text"
                                className={`form-input ${errors.lastName ? 'border-danger' : ''}`}
                                value={formData.lastName}
                                onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                                placeholder="e.g. Smith"
                            />
                            {errors.lastName && <span className="text-danger text-sm">{errors.lastName}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">
                                {editingId ? 'New Password (leave blank to keep)' : 'Password'}
                            </label>
                            <input
                                type="password"
                                className={`form-input ${errors.password ? 'border-danger' : ''}`}
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                placeholder={editingId ? '••••••••' : 'Min. 6 characters'}
                            />
                            {errors.password && <span className="text-danger text-sm">{errors.password}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Confirm Password</label>
                            <input
                                type="password"
                                className={`form-input ${errors.confirmPassword ? 'border-danger' : ''}`}
                                value={formData.confirmPassword}
                                onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                                placeholder="Repeat password"
                            />
                            {errors.confirmPassword && <span className="text-danger text-sm">{errors.confirmPassword}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Role</label>
                            <select
                                className="form-input"
                                value={formData.role}
                                onChange={e => setFormData({ ...formData, role: e.target.value })}
                            >
                                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex items-center gap-2 pt-6">
                            <input
                                type="checkbox"
                                id="userActive"
                                checked={formData.isActive}
                                onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                            />
                            <label htmlFor="userActive">Active</label>
                        </div>
                        <div className="col-span-2 flex gap-2">
                            <button type="submit" className="btn btn-primary">Save</button>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Last Login</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="7" className="text-center text-secondary p-8">Loading users...</td>
                            </tr>
                        ) : users.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="text-center text-secondary p-8">No users found. Click "Add User" to create one.</td>
                            </tr>
                        ) : (
                            users.map(user => (
                                <tr key={user.id}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <div style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '50%',
                                                background: user.isActive
                                                    ? 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))'
                                                    : 'var(--color-bg-tertiary)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'white',
                                                fontWeight: '600',
                                                fontSize: '0.75rem'
                                            }}>
                                                {getInitials(user.firstName, user.lastName)}
                                            </div>
                                            <span className="font-medium">{user.firstName} {user.lastName}</span>
                                        </div>
                                    </td>
                                    <td>{user.username}</td>
                                    <td>{user.email}</td>
                                    <td>
                                        <span className={`badge ${user.role === ROLES.ADMIN ? 'badge-danger' :
                                                user.role === ROLES.MANAGER ? 'badge-warning' :
                                                    user.role === ROLES.ACCOUNTANT ? 'badge-info' :
                                                        'badge-secondary'
                                            }`}>
                                            {ROLE_LABELS[user.role] || user.role}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`badge ${user.isActive ? 'badge-success' : 'badge-secondary'}`}>
                                            {user.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                                        {user.lastLogin
                                            ? new Date(user.lastLogin).toLocaleString()
                                            : 'Never'
                                        }
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(user)}>Edit</button>
                                            <button
                                                className={`btn btn-ghost btn-sm ${user.isActive ? 'text-warning' : 'text-success'}`}
                                                onClick={() => toggleUserStatus(user.id, user.isActive)}
                                            >
                                                {user.isActive ? 'Disable' : 'Enable'}
                                            </button>
                                            <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleDelete(user.id)}>Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
