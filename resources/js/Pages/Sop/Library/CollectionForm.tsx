import CollectionFormPage, { CollectionFormPageProps } from '@/Components/templates/CollectionFormPage';

export default function CollectionForm(props: Omit<CollectionFormPageProps, 'baseUrl'>) {
    return <CollectionFormPage {...props} baseUrl="/sop" canDelete={true} />;
}
