import { describe, expect, it, vi } from "vitest";

import {
  buildCellSelectionExportRecords,
  buildRowSelectionExportRecords,
  buildSelectionExportFilename,
  downloadSelectionExport,
  serializeSelectionExport,
} from "./selection-export";

describe("selection-export", () => {
  it("builds cell selection export records from the selected range", () => {
    expect(
      buildCellSelectionExportRecords({
        columnIds: ["id", "name", "notes"],
        range: {
          rowStart: 0,
          rowEnd: 1,
          columnStart: 1,
          columnEnd: 2,
        },
        rows: [
          {
            __ps_rowid: "row-1",
            id: "org_acme",
            name: "Acme Labs",
            notes: "Line 1\nLine 2",
          },
          {
            __ps_rowid: "row-2",
            id: "org_northwind",
            name: "Northwind Retail",
            notes: { owner: "ops@northwind.io" },
          },
        ],
      }),
    ).toEqual({
      columnIds: ["name", "notes"],
      records: [
        { name: "Acme Labs", notes: "Line 1\nLine 2" },
        { name: "Northwind Retail", notes: { owner: "ops@northwind.io" } },
      ],
    });
  });

  it("builds row selection export records in current row order", () => {
    expect(
      buildRowSelectionExportRecords({
        columnIds: ["id", "name"],
        rowSelectionState: {
          "row-1": true,
          "row-3": true,
        },
        rows: [
          { __ps_rowid: "row-1", id: "org_acme", name: "Acme Labs" },
          { __ps_rowid: "row-2", id: "org_northwind", name: "Northwind" },
          { __ps_rowid: "row-3", id: "org_globex", name: "Globex Corp" },
        ],
      }),
    ).toEqual({
      columnIds: ["id", "name"],
      records: [
        { id: "org_acme", name: "Acme Labs" },
        { id: "org_globex", name: "Globex Corp" },
      ],
    });
  });

  it("serializes csv exports with optional headers and escaping", () => {
    const records = {
      columnIds: ["id", "notes"],
      records: [
        { id: "org_acme", notes: 'Value with "quotes"' },
        { id: "org_northwind", notes: "Line 1\nLine 2" },
      ],
    };

    expect(
      serializeSelectionExport({
        records,
        format: "csv",
        includeColumnHeader: true,
      }),
    ).toBe(
      'id,notes\norg_acme,"Value with ""quotes"""\norg_northwind,"Line 1\nLine 2"',
    );
    expect(
      serializeSelectionExport({
        records,
        format: "csv",
        includeColumnHeader: false,
      }),
    ).toBe('org_acme,"Value with ""quotes"""\norg_northwind,"Line 1\nLine 2"');
  });

  it("serializes markdown exports with optional headers and escaping", () => {
    const records = {
      columnIds: ["name", "notes"],
      records: [{ name: "Acme | Labs", notes: "Line 1\nLine 2" }],
    };

    expect(
      serializeSelectionExport({
        records,
        format: "markdown",
        includeColumnHeader: true,
      }),
    ).toBe(
      "| name | notes |\n| --- | --- |\n| Acme \\| Labs | Line 1<br />Line 2 |",
    );
    expect(
      serializeSelectionExport({
        records,
        format: "markdown",
        includeColumnHeader: false,
      }),
    ).toBe("| Acme \\| Labs | Line 1<br />Line 2 |");
  });

  it("serializes json exports as an array of objects, ignoring the header toggle", () => {
    const records = {
      columnIds: ["id", "tags", "score"],
      records: [
        { id: "org_acme", tags: ["a", "b"], score: 12 },
        { id: "org_northwind", tags: null, score: undefined },
      ],
    };

    const expected = JSON.stringify(
      [
        { id: "org_acme", tags: ["a", "b"], score: 12 },
        { id: "org_northwind", tags: null, score: null },
      ],
      null,
      2,
    );

    expect(
      serializeSelectionExport({
        records,
        format: "json",
        includeColumnHeader: true,
      }),
    ).toBe(expected);
    expect(
      serializeSelectionExport({
        records,
        format: "json",
        includeColumnHeader: false,
      }),
    ).toBe(expected);
  });

  it("serializes bigint values as strings in json exports", () => {
    expect(
      serializeSelectionExport({
        records: {
          columnIds: ["id"],
          records: [{ id: 9007199254740993n }],
        },
        format: "json",
        includeColumnHeader: true,
      }),
    ).toBe(JSON.stringify([{ id: "9007199254740993" }], null, 2));
  });

  it("returns an empty string when there are no selected columns", () => {
    expect(
      serializeSelectionExport({
        records: { columnIds: [], records: [] },
        format: "json",
        includeColumnHeader: true,
      }),
    ).toBe("");
  });

  it("builds stable filenames for saved exports", () => {
    expect(
      buildSelectionExportFilename({
        schema: "public",
        table: "users",
        format: "csv",
      }),
    ).toBe("public-users-selection.csv");
    expect(
      buildSelectionExportFilename({
        schema: "public",
        table: "users",
        format: "markdown",
      }),
    ).toBe("public-users-selection.md");
    expect(
      buildSelectionExportFilename({
        schema: "public",
        table: "users",
        format: "json",
      }),
    ).toBe("public-users-selection.json");
  });

  it("downloads the serialized export via a temporary object url", async () => {
    const createObjectURL = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:selection-export");
    const revokeObjectURL = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => undefined);
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    downloadSelectionExport({
      content: "id,name\norg_acme,Acme Labs",
      filename: "public-users-selection.csv",
      format: "csv",
    });

    expect(createObjectURL).toHaveBeenCalledTimes(1);

    const blobArg = createObjectURL.mock.calls[0]?.[0];

    if (!(blobArg instanceof Blob)) {
      throw new Error("Expected selection export download to use a Blob");
    }

    expect(await blobArg.text()).toBe("id,name\norg_acme,Acme Labs");
    expect(blobArg.type).toBe("text/csv;charset=utf-8");
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:selection-export");
  });

  it("downloads json exports with the application/json mime type", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue(
      "blob:selection-export-json",
    );
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      () => undefined,
    );

    const createObjectURL = vi.mocked(URL.createObjectURL);

    downloadSelectionExport({
      content: '[{"id":"org_acme"}]',
      filename: "public-users-selection.json",
      format: "json",
    });

    const blobArg = createObjectURL.mock.calls.at(-1)?.[0];

    if (!(blobArg instanceof Blob)) {
      throw new Error("Expected selection export download to use a Blob");
    }

    expect(blobArg.type).toBe("application/json;charset=utf-8");
  });
});
