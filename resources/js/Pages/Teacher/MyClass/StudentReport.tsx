import StudentReportTemplate, { StudentReportTemplateProps } from '@/Components/templates/StudentReportTemplate';

export default function StudentReport(props: Omit<StudentReportTemplateProps, 'baseUrl'>) {
    return (
        <StudentReportTemplate
            {...props}
            baseUrl={`/teacher/students/${props.student.id}/report`}
        />
    );
}
