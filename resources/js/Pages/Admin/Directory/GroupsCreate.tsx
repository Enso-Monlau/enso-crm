import GroupsCreateTemplate, { GroupsCreateTemplateProps } from '@/Components/templates/GroupsCreateTemplate';

type Props = Omit<GroupsCreateTemplateProps, 'backUrl' | 'submitUrl'>;

export default function GroupsCreate(props: Props) {
    return (
        <GroupsCreateTemplate
            {...props}
            backUrl="/admin/groups"
            submitUrl="/admin/groups"
        />
    );
}
