import ExercisesPage, { ExercisesPageProps } from '@/Components/templates/ExercisesPage';

export default function Exercises(props: Omit<ExercisesPageProps, 'baseUrl' | 'canEdit'>) {
    return <ExercisesPage {...props} baseUrl="/teacher" canEdit={false} />;
}
