import TrackingCreateTemplate, { TrackingCreateTemplateProps } from '@/Components/templates/TrackingCreateTemplate';

export default function TrackingCreate(props: Omit<TrackingCreateTemplateProps, 'baseUrl'>) {
    return (
        <TrackingCreateTemplate
            {...props}
            baseUrl={`/sop/students/${props.student.id}/report`}
        />
    );
}
