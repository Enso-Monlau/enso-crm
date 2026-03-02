import React from "react";
import { ProgressBar } from "./ProgressBar";
import { Badge } from "./Badge";

interface OverviewContractRowProps {
  number: string;
  externalEntity: string;
  startDate: string | Date;
  endDate: string | Date;
}

export const OverviewContractRow: React.FC<OverviewContractRowProps> = ({
  number,
  externalEntity,
  startDate,
  endDate,
}) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const now = new Date();

  let badgeLabel = "Active";
  let badgeColor: "green" | "red" | "gray" | "blue" | "yellow";

  if (now < start) {
    badgeLabel = "Pending";
    badgeColor = "blue";
  } else if (now > end) {
    badgeLabel = "Expired";
    badgeColor = "red";
  } else {
    const oneMonthInMs = 30 * 24 * 60 * 60 * 1000;
    const timeUntilEnd = end.getTime() - now.getTime();

    if (timeUntilEnd < oneMonthInMs) {
      badgeLabel = "Expiring Soon";
      badgeColor = "yellow";
    } else {
      badgeLabel = "Active";
      badgeColor = "green";
    }
  }

  return (
    <li className="w-full px-6 py-3 gap-12 bg-white grid grid-cols-12 items-center border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
      <div className="col-span-5 flex flex-col justify-start items-start gap-0.5 pr-4">
        <span
          className="w-full text-sm text-text-main font-bold truncate"
          title={externalEntity}
        >
          {externalEntity}
        </span>
        <span className="text-xs text-text-secondary font-normal font-mono">
          #{number}
        </span>
      </div>

      <div className="col-span-4 px-2">
        <ProgressBar
          startDate={startDate}
          endDate={endDate}
          showLabels={true}
        />
      </div>

      <div className="col-span-3 flex justify-end">
        <Badge label={badgeLabel} variant={badgeColor} />
      </div>
    </li>
  );
};
