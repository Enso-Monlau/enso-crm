import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { RolesTable, RoleData } from '@/Components/modules/RolesTable';
import { Head } from '@inertiajs/react';

interface Props {
    roles: RoleData[];
}

export default function Roles({ roles }: Props) {
    return (
        <MainLayout>
            <Head title="Roles" />

            <PageHeader
                title="Roles y permisos"
                description="Referencia de roles del sistema y sus permisos asignados"
            />

            <RolesTable roles={roles} />
        </MainLayout>
    );
}
