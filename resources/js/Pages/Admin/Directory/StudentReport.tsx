import StudentReportTemplate, { StudentReportTemplateProps } from '@/Components/templates/StudentReportTemplate';

export default function StudentReport(props: Omit<StudentReportTemplateProps, 'baseUrl'>) {
    return (
        <StudentReportTemplate
            {...props}
            baseUrl={`/admin/users/${props.student.id}/report`}
        />
    );
}
