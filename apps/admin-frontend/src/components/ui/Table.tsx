import type { ReactNode } from "react";

import clsx from "clsx";

type TableProps = {
  children: ReactNode;

  className?: string;
};

type HeadProps = {
  children: ReactNode;
};

type BodyProps = {
  children: ReactNode;
};

type RowProps = {
  children: ReactNode;

  hover?: boolean;

  onClick?: () => void;

  className?: string;
};

type CellProps = {
  children: ReactNode;

  align?: "left" | "center" | "right";

  className?: string;
};

function Table({
  children,
  className,
}: TableProps) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div className="overflow-x-auto">
        <table
          className={clsx(
            "w-full border-collapse text-sm",
            className,
          )}
        >
          {children}
        </table>
      </div>
    </div>
  );
}

function Head({
  children,
}: HeadProps) {
  return (
    <thead className="border-b border-line bg-surface-muted">
      {children}
    </thead>
  );
}

function Body({
  children,
}: BodyProps) {
  return <tbody>{children}</tbody>;
}

function Row({
  children,
  hover = true,
  onClick,
  className,
}: RowProps) {
  return (
    <tr
      onClick={onClick}
      className={clsx(
        "border-b border-line transition-colors last:border-none",
        hover && "hover:bg-surface-muted/70",
        onClick && "cursor-pointer",
        className,
      )}
    >
      {children}
    </tr>
  );
}

function HeaderCell({
  children,
  align = "left",
  className,
}: CellProps) {
  return (
    <th
      className={clsx(
        "whitespace-nowrap px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle",
        align === "center" && "text-center",
        align === "right" && "text-right",
        className,
      )}
    >
      {children}
    </th>
  );
}

function Cell({
  children,
  align = "left",
  className,
}: CellProps) {
  return (
    <td
      className={clsx(
        "px-5 py-4 text-sm text-ink-soft",
        align === "center" && "text-center",
        align === "right" && "text-right",
        className,
      )}
    >
      {children}
    </td>
  );
}

Table.Head = Head;
Table.Body = Body;
Table.Row = Row;
Table.HeaderCell = HeaderCell;
Table.Cell = Cell;

export default Table;
