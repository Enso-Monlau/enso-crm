import ExercisesPage, { ExercisesPageProps } from '@/Components/templates/ExercisesPage';

export default function Exercises(props: Omit<ExercisesPageProps, 'baseUrl'>) {
    return <ExercisesPage {...props} baseUrl="/teacher" />;
}
