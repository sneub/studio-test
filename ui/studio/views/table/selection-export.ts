import type { RowSelectionState } from "@tanstack/react-table";

import type { GridSelectionRange } from "../../grid/cell-selection";

export type SelectionExportFormat = "csv" | "markdown" | "json";

export interface SelectionExportRecords {
  columnIds: string[];
  records: Record<string, unknown>[];
}

export function buildCellSelectionExportRecords(args: {
  range: GridSelectionRange;
  rows: Record<string, unknown>[];
  columnIds: string[];
}): SelectionExportRecords {
  const { columnIds, range, rows } = args;
  const selectedColumnIds: string[] = [];

  for (
    let columnIndex = range.columnStart;
    columnIndex <= range.columnEnd;
    columnIndex++
  ) {
    const columnId = columnIds[columnIndex];

    if (!columnId) {
      continue;
    }

    selectedColumnIds.push(columnId);
  }

  if (selectedColumnIds.length === 0) {
    return {
      columnIds: [],
      records: [],
    };
  }

  const records: Record<string, unknown>[] = [];

  for (let rowIndex = range.rowStart; rowIndex <= range.rowEnd; rowIndex++) {
    const row = rows[rowIndex];

    if (!row) {
      continue;
    }

    records.push(pickSelectionExportRecord(row, selectedColumnIds));
  }

  return {
    columnIds: selectedColumnIds,
    records,
  };
}

export function buildRowSelectionExportRecords(args: {
  rows: Record<string, unknown>[];
  rowSelectionState: RowSelectionState;
  columnIds: string[];
}): SelectionExportRecords {
  const { columnIds, rowSelectionState, rows } = args;

  if (columnIds.length === 0) {
    return {
      columnIds: [],
      records: [],
    };
  }

  const records = rows
    .filter((row) => {
      const rowId = row.__ps_rowid;

      return typeof rowId === "string" && rowSelectionState[rowId] === true;
    })
    .map((row) => pickSelectionExportRecord(row, columnIds));

  return {
    columnIds: [...columnIds],
    records,
  };
}

function pickSelectionExportRecord(
  row: Record<string, unknown>,
  columnIds: string[],
): Record<string, unknown> {
  const record: Record<string, unknown> = {};

  for (const columnId of columnIds) {
    record[columnId] = row[columnId];
  }

  return record;
}

export function serializeSelectionExport(args: {
  records: SelectionExportRecords;
  format: SelectionExportFormat;
  includeColumnHeader: boolean;
}): string {
  const { format, includeColumnHeader, records } = args;

  if (records.columnIds.length === 0) {
    return "";
  }

  if (format === "json") {
    return serializeSelectionExportJson({ records });
  }

  const table = toSelectionExportStringTable(records);

  if (format === "csv") {
    return serializeSelectionExportCsv({ includeColumnHeader, table });
  }

  return serializeSelectionExportMarkdown({ includeColumnHeader, table });
}

export function buildSelectionExportFilename(args: {
  schema: string;
  table: string;
  format: SelectionExportFormat;
}): string {
  const extension =
    args.format === "csv" ? "csv" : args.format === "json" ? "json" : "md";

  return `${args.schema}-${args.table}-selection.${extension}`;
}

export function downloadSelectionExport(args: {
  content: string;
  filename: string;
  format: SelectionExportFormat;
}) {
  const { content, filename, format } = args;

  const blob = new Blob([content], {
    type: getSelectionExportMimeType(format),
  });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

function getSelectionExportMimeType(format: SelectionExportFormat): string {
  if (format === "csv") {
    return "text/csv;charset=utf-8";
  }

  if (format === "json") {
    return "application/json;charset=utf-8";
  }

  return "text/markdown;charset=utf-8";
}

interface SelectionExportStringTable {
  columnIds: string[];
  rows: string[][];
}

function toSelectionExportStringTable(
  records: SelectionExportRecords,
): SelectionExportStringTable {
  return {
    columnIds: records.columnIds,
    rows: records.records.map((record) =>
      records.columnIds.map((columnId) =>
        stringifySelectionExportValue(record[columnId]),
      ),
    ),
  };
}

function serializeSelectionExportCsv(args: {
  table: SelectionExportStringTable;
  includeColumnHeader: boolean;
}): string {
  const { includeColumnHeader, table } = args;
  const lines: string[] = [];

  if (includeColumnHeader) {
    lines.push(serializeCsvRow(table.columnIds));
  }

  for (const row of table.rows) {
    lines.push(serializeCsvRow(row));
  }

  return lines.join("\n");
}

function serializeCsvRow(values: string[]): string {
  return values.map(escapeCsvValue).join(",");
}

function escapeCsvValue(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }

  return value;
}

function serializeSelectionExportMarkdown(args: {
  table: SelectionExportStringTable;
  includeColumnHeader: boolean;
}): string {
  const { includeColumnHeader, table } = args;
  const lines: string[] = [];

  if (includeColumnHeader) {
    lines.push(serializeMarkdownRow(table.columnIds));
    lines.push(`| ${table.columnIds.map(() => "---").join(" | ")} |`);
  }

  for (const row of table.rows) {
    lines.push(serializeMarkdownRow(row));
  }

  return lines.join("\n");
}

function serializeMarkdownRow(values: string[]): string {
  return `| ${values.map(escapeMarkdownValue).join(" | ")} |`;
}

function escapeMarkdownValue(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("|", "\\|")
    .replaceAll("\r\n", "<br />")
    .replaceAll("\n", "<br />")
    .replaceAll("\r", "<br />");
}

function serializeSelectionExportJson(args: {
  records: SelectionExportRecords;
}): string {
  const { records } = args;

  const jsonRows = records.records.map((record) => {
    const jsonRecord: Record<string, unknown> = {};

    for (const columnId of records.columnIds) {
      jsonRecord[columnId] = normalizeSelectionExportJsonValue(
        record[columnId],
      );
    }

    return jsonRecord;
  });

  return JSON.stringify(jsonRows, null, 2);
}

function normalizeSelectionExportJsonValue(value: unknown): unknown {
  if (value === undefined) {
    return null;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  return value;
}

function stringifySelectionExportValue(value: unknown): string {
  if (value == null) {
    return "";
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}
