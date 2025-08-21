import React from 'react';

interface ProgressPulseProps {
    color: 'blue' | 'orange' | 'purple';
    size?: 'sm' | 'md' | 'lg';
}

export const ProgressPulse: React.FC<ProgressPulseProps> = ({ color, size = 'md' }) => {
    const sizeClasses = {
        sm: 'w-8 h-8',
        md: 'w-12 h-12',
        lg: 'w-16 h-16'
    };

    const colorClasses = {
        blue: 'border-blue-200 border-t-blue-500',
        orange: 'border-orange-200 border-t-orange-500',
        purple: 'border-purple-200 border-t-purple-500'
    };

    const pulseColorClasses = {
        blue: 'bg-blue-100 dark:bg-blue-900/30',
        orange: 'bg-orange-100 dark:bg-orange-900/30',
        purple: 'bg-purple-100 dark:bg-purple-900/30'
    };

    return (
        <div className="relative flex items-center justify-center">
            {/* Pulsing background circles */}
            <div className={`absolute ${sizeClasses[size]} ${pulseColorClasses[color]} rounded-full animate-ping opacity-20`}></div>
            <div className={`absolute ${sizeClasses[size]} ${pulseColorClasses[color]} rounded-full animate-ping opacity-10`} style={{ animationDelay: '0.5s' }}></div>
            
            {/* Main spinner */}
            <div className={`${sizeClasses[size]} border-4 ${colorClasses[color]} rounded-full animate-spin relative z-10`}>
                {/* Inner glow effect */}
                <div className={`absolute inset-1 ${pulseColorClasses[color]} rounded-full animate-pulse opacity-30`}></div>
            </div>
        </div>
    );
};