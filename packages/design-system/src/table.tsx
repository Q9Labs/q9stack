import type { ReactNode } from "react";

export interface TableProps {
  /** Names the table for assistive tech. */
  readonly label: string;
  readonly children: ReactNode;
  /** Caps the height so long tables scroll inside the frame under a sticky header. */
  readonly scroll?: boolean | undefined;
}

export function Table({ label, children, scroll = false }: TableProps) {
  return (
    <div className="q9-table-frame" data-max-height={scroll ? "" : undefined}>
      <table className="q9-table" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }: { readonly children: ReactNode }) {
  return <thead>{children}</thead>;
}

export function TableBody({ children }: { readonly children: ReactNode }) {
  return <tbody className="q9-table-body">{children}</tbody>;
}

export function TableRow({
  children,
  selected = false,
}: {
  readonly children: ReactNode;
  readonly selected?: boolean | undefined;
}) {
  return (
    <tr className="q9-table-row" data-selected={selected ? "" : undefined}>
      {children}
    </tr>
  );
}

interface CellProps {
  readonly children?: ReactNode;
  /** Tabular figures, end-aligned, so digits line up down the column. */
  readonly numeric?: boolean | undefined;
}

export function TableHeader({ children, numeric = false }: CellProps) {
  return (
    <th className="q9-table-header" scope="col" data-numeric={numeric ? "" : undefined}>
      {children}
    </th>
  );
}

export function TableCell({ children, numeric = false }: CellProps) {
  return (
    <td className="q9-table-cell" data-numeric={numeric ? "" : undefined}>
      {children}
    </td>
  );
}
