import { LucideIcon } from 'lucide-react';

interface DashboardCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: LucideIcon;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    color?: 'blue' | 'green' | 'orange' | 'purple' | 'gold' | 'white' | 'destructive';
}

const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    orange: 'bg-orange-500',
    purple: 'bg-purple-500',
    gold: 'bg-accent',
    white: 'bg-white',
    destructive: 'bg-destructive',
};

export function DashboardCard({
    title,
    value,
    subtitle,
    icon: Icon,
    trend,
    color = 'blue'
}: DashboardCardProps) {
    return (
        <div className="luxe-card border-none group hover:translate-y-[-4px] transition-all duration-500">
            <div className="flex items-start justify-between">
                <div className="space-y-1">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/80">{title}</h3>
                    <p className="text-2xl font-black tracking-tight text-primary dark:text-white">{value}</p>
                </div>
                <div className="p-3 rounded-2xl bg-accent/10 text-accent group-hover:bg-accent group-hover:text-white transition-all duration-300 shadow-sm shadow-accent/5">
                    <Icon className="w-5 h-5" />
                </div>
            </div>

            <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10 dark:border-white/5">
                {subtitle && (
                    <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">{subtitle}</p>
                )}

                {trend && (
                    <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${trend.isPositive
                            ? 'bg-green-500/10 text-green-600'
                            : 'bg-destructive/10 text-destructive'
                            } border border-white/5`}>
                            {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
