import CollectionsPage, { CollectionsPageProps } from '@/Components/templates/CollectionsPage';

export default function Collections(props: Omit<CollectionsPageProps, 'baseUrl'>) {
    return <CollectionsPage {...props} baseUrl="/teacher" />;
}
