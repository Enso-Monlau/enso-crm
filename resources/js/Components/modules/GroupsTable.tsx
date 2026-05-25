import React from "react";
import { Pencil, Sun, Cloud, ArrowRight, Lock } from "lucide-react";
import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from "../ui/Table";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { IconWrapper } from "../ui/IconWrapper";

export interface GroupData {
    id: string;
    name: string;
    source?: "local" | "ad";
    teacherName?: string;
    studentsCount?: number;
    roleName?: string;
    isMine?: boolean;
    isSystem?: boolean;
    type?: string;
    risk?: { low: number; high: number; medium: number };
    climate?: "sunny" | "cloudy" | null;
}

interface GroupsTableProps {
    groups: GroupData[];
    role: "admin" | "edu" | "sop";
    onEdit?: (id: string) => void;
    onView?: (id: string) => void;
}

const TYPE_LABELS: Record<string, string> = {
    class:        "Clase",
    intervention: "Intervención",
    cohort:       "Cohorte",
    other:        "Otro",
};

function GroupTypeCell({ isSystem, type }: { isSystem?: boolean; type?: string }) {
    if (isSystem) {
        return (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium bg-bg-app text-text-muted border border-border-line font-sans">
                <Lock size={10} />
                Sistema
            </span>
        );
    }
    if (type && TYPE_LABELS[type]) {
        return <span className="text-sm text-text-body font-sans">{TYPE_LABELS[type]}</span>;
    }
    return <span className="text-sm text-text-muted font-sans">—</span>;
}

export const GroupsTable: React.FC<GroupsTableProps> = ({
    groups,
    role,
    onEdit,
    onView,
}) => {
    const isAdmin = role === "admin";
    const isSop   = role === "sop";
    const showType = isAdmin || isSop;

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead className="w-[8%]">ID</TableHead>}
                    <TableHead className={isAdmin ? "w-[42%]" : isSop ? "w-[27%]" : "w-[35%]"}>
                        Grupo
                    </TableHead>

                    {showType && (
                        <TableHead className={isAdmin ? "w-[18%]" : "w-[13%]"}>
                            Tipo
                        </TableHead>
                    )}

                    {isAdmin ? (
                        <TableHead className="w-[15%] text-right">
                            Alumnos
                        </TableHead>
                    ) : (
                        <>
                            <TableHead className="w-[12%]">Alumnos</TableHead>
                            <TableHead className="w-[25%]">Riesgo</TableHead>
                            <TableHead className="w-[10%] text-center">
                                Clima
                            </TableHead>
                        </>
                    )}

                    <TableHead className="text-right w-[15%]" />
                </TableRow>
            </TableHeader>

            <TableBody>
                {groups.map((group) => (
                    <TableRow key={group.id}>
                        {isAdmin && (
                            <TableCell className="text-text-muted text-xs font-mono">
                                #{group.id}
                            </TableCell>
                        )}

                        <TableCell>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-text-main text-sm">
                                    {group.name}
                                </span>
                                {!isSop && !group.isSystem && group.roleName && (
                                    <Badge
                                        label={group.roleName}
                                        variant="gray"
                                        withDot={false}
                                    />
                                )}
                            </div>
                            {group.isMine && (
                                <Badge
                                    label="Mi grupo"
                                    variant="blue"
                                    withDot={false}
                                />
                            )}
                        </TableCell>

                        {showType && (
                            <TableCell>
                                <GroupTypeCell isSystem={group.isSystem} type={group.type} />
                            </TableCell>
                        )}

                        {isAdmin ? (
                            <TableCell className="text-text-body text-sm text-right">
                                {group.studentsCount ?? 0}
                            </TableCell>
                        ) : (
                            <>
                                <TableCell className="text-text-body text-sm">
                                    {group.studentsCount ?? 0}
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1.5">
                                        <Badge
                                            label={String(group.risk?.low ?? 0)}
                                            variant="green"
                                            withDot={false}
                                        />
                                        <Badge
                                            label={String(group.risk?.medium ?? 0)}
                                            variant="yellow"
                                            withDot={false}
                                        />
                                        <Badge
                                            label={String(group.risk?.high ?? 0)}
                                            variant="red"
                                            withDot={false}
                                        />
                                    </div>
                                </TableCell>
                                <TableCell className="text-center">
                                    {group.climate != null ? (
                                        <IconWrapper
                                            icon={
                                                group.climate === "sunny" ? (
                                                    <Sun size={16} />
                                                ) : (
                                                    <Cloud size={16} />
                                                )
                                            }
                                            variant="transparent"
                                            theme={
                                                group.climate === "sunny"
                                                    ? "success"
                                                    : "warning"
                                            }
                                        />
                                    ) : (
                                        <span className="text-text-muted text-sm">
                                            —
                                        </span>
                                    )}
                                </TableCell>
                            </>
                        )}

                        <TableCell>
                            <div className="flex items-center justify-end gap-2">
                                {isAdmin ? (
                                    <Button
                                        variant="icon-only"
                                        icon={<Pencil size={16} />}
                                        aria-label="Editar"
                                        onClick={() => onEdit?.(group.id)}
                                    />
                                ) : (
                                    <>
                                        {(isSop) && onEdit && (
                                            <Button
                                                variant="icon-only"
                                                icon={<Pencil size={16} />}
                                                aria-label="Editar grupo"
                                                onClick={() => onEdit(group.id)}
                                            />
                                        )}
                                        <Button
                                            variant="icon-only"
                                            icon={<ArrowRight size={16} />}
                                            aria-label="Ver grupo"
                                            onClick={() => onView?.(group.id)}
                                        />
                                    </>
                                )}
                            </div>
                        </TableCell>
                    </TableRow>
                ))}

                {groups.length === 0 && (
                    <TableRow>
                        <TableCell
                            colSpan={showType ? 6 : 5}
                            className="py-12 text-center text-text-muted text-sm italic"
                        >
                            No hay grupos
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
};
