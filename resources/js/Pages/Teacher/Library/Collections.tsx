import CollectionsPage, { CollectionsPageProps } from '@/Components/templates/CollectionsPage';

export default function Collections(props: Omit<CollectionsPageProps, 'baseUrl' | 'canCreate' | 'canDelete'>) {
    return <CollectionsPage {...props} baseUrl="/teacher" canCreate={false} canDelete={false} />;
}
