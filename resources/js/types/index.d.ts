export type Role = 'admin' | 'sop' | 'teacher' | 'student' | 'family';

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

export interface ActionNotification {
    id: string;
    type: 'pending_chat' | 'pending_session' | 'rejected_session' | 'rejected_chat' | 'pending_appointment' | 'collection_assigned' | 'admin_request' | 'admin_request_updated';
    title: string;
    body: string;
    variant: 'yellow' | 'red' | 'green';
    appointmentId?: string;
}

export interface FamilyStudent {
    id: string;
    name: string;
}

export interface PageProps extends Record<string, unknown> {
    auth: {
        user: User;
    };
    upcomingNotifications?: UpcomingNotification[];
    actionNotifications?: ActionNotification[];
    familyStudents?: FamilyStudent[];
    familySelectedStudentId?: string | null;
}
