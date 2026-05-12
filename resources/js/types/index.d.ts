export type Role = 'admin' | 'sop' | 'teacher' | 'student' | 'tutor';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    avatar_path?: string;
}

export interface UpcomingNotification {
    id: string;
    title: string;
    dateLabel: string;
}

export interface PageProps extends Record<string, unknown> {
    auth: {
        user: User;
    };
    upcomingNotifications?: UpcomingNotification[];
}
