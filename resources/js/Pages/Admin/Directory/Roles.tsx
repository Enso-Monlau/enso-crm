import { useState } from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { RolesTable, RoleData } from '@/Components/modules/RolesTable';
import { RoleMembersSlideOver } from '@/Components/modules/RoleMembersSlideOver';
import { Head } from '@inertiajs/react';

interface Props {
    roles: RoleData[];
}

export default function Roles({ roles }: Props) {
    const [managingRole, setManagingRole] = useState<RoleData | null>(null);

    return (
        <MainLayout>
            <Head title="Roles" />

            <PageHeader
                title="Roles y permisos"
                description="Gestión de roles del sistema, permisos y miembros asignados"
            />

            <RolesTable roles={roles} onManageMembers={setManagingRole} />

            {managingRole && (
                <RoleMembersSlideOver
                    isOpen={managingRole !== null}
                    onClose={() => setManagingRole(null)}
                    roleId={managingRole.id}
                    roleLabel={managingRole.label}
                    roleName={managingRole.name}
                    systemGroupName={managingRole.systemGroup?.name ?? managingRole.label}
                />
            )}
        </MainLayout>
    );
}
