/** Sample table seeded when switching the content-modal to the "table" variant. */
export const DEFAULT_TABLE_SAMPLE = {
  columns: [{ label: "Columna 1" }, { label: "Columna 2" }],
  rows: [
    { c1: "Valor A1", c2: "Valor B1" },
    { c1: "Valor A2", c2: "Valor B2" },
  ],
};

export function withDefaultTableConfig(
  config: Record<string, unknown>,
  variant: string,
): Record<string, unknown> {
  if (variant !== "table") return config;
  const columns = config.columns as unknown[] | undefined;
  const rows = config.rows as unknown[] | undefined;
  if (columns?.length && rows?.length) return config;
  return {
    ...config,
    columns: columns?.length ? columns : DEFAULT_TABLE_SAMPLE.columns,
    rows: rows?.length ? rows : DEFAULT_TABLE_SAMPLE.rows,
  };
}
