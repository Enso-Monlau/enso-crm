import CollectionFormPage, { CollectionFormPageProps } from '@/Components/templates/CollectionFormPage';

export default function CollectionForm(props: Omit<CollectionFormPageProps, 'baseUrl' | 'readOnly'>) {
    return <CollectionFormPage {...props} baseUrl="/teacher" readOnly canDelete={false} />;
}
