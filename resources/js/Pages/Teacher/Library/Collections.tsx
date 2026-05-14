import CollectionsPage, { CollectionsPageProps } from '@/Components/templates/CollectionsPage';

export default function Collections(props: Omit<CollectionsPageProps, 'baseUrl' | 'canCreate'| 'canEdit'>) {
    return <CollectionsPage {...props} baseUrl="/teacher" canCreate={false} canEdit={false} />;
}
