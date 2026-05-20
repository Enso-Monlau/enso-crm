import React from 'react';
import { Head } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { AdminRequestsPanel, AdminRequest } from '@/Components/modules/AdminRequestsPanel';

interface Props {
    requests: AdminRequest[];
}

export default function Requests({ requests }: Props) {
    return (
        <MainLayout>
            <Head title="Solicitudes recibidas" />

            <PageHeader
                title="Solicitudes recibidas"
            />

                <AdminRequestsPanel requests={requests} />
        </MainLayout>
    );
}
