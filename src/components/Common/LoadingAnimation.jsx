import React, { useEffect, useState } from 'react';
import './LoadingAnimation.css';

export default function LoadingAnimation({ onComplete }) {
    const [progress, setProgress] = useState(0);
    const [fadeOut, setFadeOut] = useState(false);

    useEffect(() => {
        // Simulate loading progress - slower for premium feel
        const interval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval);
                    setTimeout(() => {
                        setFadeOut(true);
                        setTimeout(() => onComplete && onComplete(), 800);
                    }, 500);
                    return 100;
                }
                return prev + 1; // Slower increment
            });
        }, 50); // Slower interval

        return () => clearInterval(interval);
    }, [onComplete]);

    return (
        <div className={`loading-animation-container ${fadeOut ? 'fade-out' : ''}`}>
            <div className="loading-content">
                {/* 3D Ship Container */}
                <div className="ship-container">
                    <div className="ship-3d">
                        <div className="ship-body">
                            <div className="ship-front"></div>
                            <div className="ship-back"></div>
                            <div className="ship-left"></div>
                            <div className="ship-right"></div>
                            <div className="ship-top"></div>
                            <div className="ship-bottom"></div>
                        </div>
                        <div className="ship-cabin">
                            <div className="cabin-front"></div>
                            <div className="cabin-back"></div>
                            <div className="cabin-left"></div>
                            <div className="cabin-right"></div>
                            <div className="cabin-top"></div>
                        </div>
                    </div>

                    {/* Animated waves */}
                    <div className="waves">
                        <div className="wave wave-1"></div>
                        <div className="wave wave-2"></div>
                        <div className="wave wave-3"></div>
                    </div>
                </div>

                {/* Branding */}
                <div className="loading-branding">
                    <h1 className="brand-title">
                        <span className="brand-ship">Ship</span>
                        <span className="brand-happens">Happens</span>
                    </h1>
                    <p className="brand-subtitle">Transport Management System</p>
                </div>

                {/* Progress bar */}
                <div className="loading-progress">
                    <div className="progress-bar">
                        <div
                            className="progress-fill"
                            style={{ width: `${progress}%` }}
                        ></div>
                    </div>
                    <div className="progress-text">{progress}%</div>
                </div>

                <p className="loading-message">Initializing system...</p>
            </div>
        </div>
    );
}
