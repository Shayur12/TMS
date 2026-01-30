import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../db/db';

const AuthContext = createContext(null);

// Available roles in the system
export const ROLES = {
    ADMIN: 'admin',
    MANAGER: 'manager',
    OPERATOR: 'operator',
    ACCOUNTANT: 'accountant',
    VIEWER: 'viewer'
};

export const ROLE_LABELS = {
    [ROLES.ADMIN]: 'Administrator',
    [ROLES.MANAGER]: 'Manager',
    [ROLES.OPERATOR]: 'Operator',
    [ROLES.ACCOUNTANT]: 'Accountant',
    [ROLES.VIEWER]: 'Viewer'
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Check for existing session on mount
    useEffect(() => {
        const savedSession = localStorage.getItem('tms_session');
        if (savedSession) {
            try {
                const sessionData = JSON.parse(savedSession);
                // Verify user still exists in DB
                db.users.get(sessionData.userId).then(existingUser => {
                    if (existingUser && existingUser.isActive) {
                        setUser(existingUser);
                        setIsAuthenticated(true);
                    } else {
                        localStorage.removeItem('tms_session');
                    }
                    setIsLoading(false);
                });
            } catch (e) {
                localStorage.removeItem('tms_session');
                setIsLoading(false);
            }
        } else {
            setIsLoading(false);
        }
    }, []);

    const login = async (username, password) => {
        try {
            // Find user by username or email
            const foundUser = await db.users
                .where('username').equalsIgnoreCase(username)
                .or('email').equalsIgnoreCase(username)
                .first();

            if (!foundUser) {
                return { success: false, error: 'User not found' };
            }

            if (!foundUser.isActive) {
                return { success: false, error: 'Account is disabled. Contact administrator.' };
            }

            // Check password (in a real app, this would be hashed)
            if (foundUser.password !== password) {
                return { success: false, error: 'Invalid password' };
            }

            // Update last login
            await db.users.update(foundUser.id, {
                lastLogin: new Date().toISOString()
            });

            // Save session
            const sessionData = {
                userId: foundUser.id,
                loginTime: new Date().toISOString()
            };
            localStorage.setItem('tms_session', JSON.stringify(sessionData));

            setUser(foundUser);
            setIsAuthenticated(true);

            return { success: true };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: 'An error occurred during login' };
        }
    };

    const logout = () => {
        localStorage.removeItem('tms_session');
        setUser(null);
        setIsAuthenticated(false);
    };

    const updateUserProfile = async (updates) => {
        if (!user) return { success: false, error: 'Not authenticated' };

        try {
            await db.users.update(user.id, updates);
            const updatedUser = await db.users.get(user.id);
            setUser(updatedUser);
            return { success: true };
        } catch (error) {
            console.error('Profile update error:', error);
            return { success: false, error: 'Failed to update profile' };
        }
    };

    const changePassword = async (currentPassword, newPassword) => {
        if (!user) return { success: false, error: 'Not authenticated' };

        if (user.password !== currentPassword) {
            return { success: false, error: 'Current password is incorrect' };
        }

        try {
            await db.users.update(user.id, { password: newPassword });
            return { success: true };
        } catch (error) {
            console.error('Password change error:', error);
            return { success: false, error: 'Failed to change password' };
        }
    };

    const hasRole = (requiredRoles) => {
        if (!user) return false;
        if (Array.isArray(requiredRoles)) {
            return requiredRoles.includes(user.role);
        }
        return user.role === requiredRoles;
    };

    const isAdmin = () => hasRole(ROLES.ADMIN);

    const value = {
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
        updateUserProfile,
        changePassword,
        hasRole,
        isAdmin,
        ROLES,
        ROLE_LABELS
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;
