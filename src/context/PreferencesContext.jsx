import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { db } from '../db/db';
import { useAuth } from './AuthContext';

const PreferencesContext = createContext(null);

// Default preferences
const DEFAULT_PREFERENCES = {
    // Appearance
    darkMode: true,
    compactView: false,

    // Behavior
    autoLogout: 30, // minutes, 0 = never

    // Notifications
    emailNotifications: true,
    invoiceAlerts: true,
    tripUpdates: true,
    systemAnnouncements: true
};

export function PreferencesProvider({ children }) {
    const { user, isAuthenticated } = useAuth();
    const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
    const [isLoading, setIsLoading] = useState(true);
    const [lastActivity, setLastActivity] = useState(Date.now());

    // Load user preferences when user changes
    useEffect(() => {
        async function loadPreferences() {
            if (!user?.id) {
                setPreferences(DEFAULT_PREFERENCES);
                setIsLoading(false);
                return;
            }

            try {
                const userPrefs = await db.userPreferences.where('userId').equals(user.id).first();
                if (userPrefs) {
                    setPreferences({ ...DEFAULT_PREFERENCES, ...userPrefs.settings });
                } else {
                    setPreferences(DEFAULT_PREFERENCES);
                }
            } catch (error) {
                console.error('Error loading preferences:', error);
                setPreferences(DEFAULT_PREFERENCES);
            }
            setIsLoading(false);
        }

        loadPreferences();
    }, [user?.id]);

    // Apply dark mode to document
    useEffect(() => {
        if (preferences.darkMode) {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.body.classList.add('dark-mode');
            document.body.classList.remove('light-mode');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
            document.body.classList.add('light-mode');
            document.body.classList.remove('dark-mode');
        }
    }, [preferences.darkMode]);

    // Apply compact view
    useEffect(() => {
        if (preferences.compactView) {
            document.body.classList.add('compact-view');
        } else {
            document.body.classList.remove('compact-view');
        }
    }, [preferences.compactView]);

    // Auto-logout functionality
    useEffect(() => {
        if (!isAuthenticated || preferences.autoLogout === 0) return;

        const checkInactivity = () => {
            const inactiveMinutes = (Date.now() - lastActivity) / 1000 / 60;
            if (inactiveMinutes >= preferences.autoLogout) {
                // Trigger logout
                window.dispatchEvent(new CustomEvent('auto-logout'));
            }
        };

        const interval = setInterval(checkInactivity, 60000); // Check every minute

        return () => clearInterval(interval);
    }, [isAuthenticated, preferences.autoLogout, lastActivity]);

    // Track user activity
    useEffect(() => {
        if (!isAuthenticated) return;

        const updateActivity = () => setLastActivity(Date.now());

        // Track various user interactions
        window.addEventListener('mousemove', updateActivity);
        window.addEventListener('keydown', updateActivity);
        window.addEventListener('click', updateActivity);
        window.addEventListener('scroll', updateActivity);

        return () => {
            window.removeEventListener('mousemove', updateActivity);
            window.removeEventListener('keydown', updateActivity);
            window.removeEventListener('click', updateActivity);
            window.removeEventListener('scroll', updateActivity);
        };
    }, [isAuthenticated]);

    // Save preferences to database
    const savePreferences = useCallback(async (newPreferences) => {
        if (!user?.id) return { success: false, error: 'Not authenticated' };

        const updatedPrefs = { ...preferences, ...newPreferences };
        setPreferences(updatedPrefs);

        try {
            const existing = await db.userPreferences.where('userId').equals(user.id).first();

            if (existing) {
                await db.userPreferences.update(existing.id, {
                    settings: updatedPrefs,
                    updatedAt: new Date().toISOString()
                });
            } else {
                await db.userPreferences.add({
                    userId: user.id,
                    settings: updatedPrefs,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving preferences:', error);
            return { success: false, error: 'Failed to save preferences' };
        }
    }, [user?.id, preferences]);

    // Update a single preference
    const updatePreference = useCallback((key, value) => {
        return savePreferences({ [key]: value });
    }, [savePreferences]);

    // Toggle a boolean preference
    const togglePreference = useCallback((key) => {
        return savePreferences({ [key]: !preferences[key] });
    }, [savePreferences, preferences]);

    const value = {
        preferences,
        isLoading,
        savePreferences,
        updatePreference,
        togglePreference,
        DEFAULT_PREFERENCES
    };

    return (
        <PreferencesContext.Provider value={value}>
            {children}
        </PreferencesContext.Provider>
    );
}

export function usePreferences() {
    const context = useContext(PreferencesContext);
    if (!context) {
        throw new Error('usePreferences must be used within a PreferencesProvider');
    }
    return context;
}

export default PreferencesContext;
