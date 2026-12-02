import { getLifetimeTotal, toReportedUsage } from "./usage.js";
/**
 * Build a record's `SubagentInfo`. A key whose value is unknown is omitted,
 * never present as `undefined`, as on `subagents:usage`.
 */
export function toSubagentInfo(record, now = Date.now()) {
    // `lifetimeUsage` is lifetime-accumulated (Σ over every assistant
    // message_end), so it survives compaction: input + output ≤ total always.
    const u = record.lifetimeUsage;
    const total = getLifetimeTotal(u);
    // Two conventions, kept as they shipped. `usage` is pi's own `Usage`, so
    // `usage.cost.total` is where a listener already looks. `tokens` is a flat
    // view model like pi's `SessionStats`, carrying the DISPLAY total. Neither
    // derives from the other. Both are ungated by `showCost`: that governs what
    // a human is shown, not what the event carries.
    const usage = toReportedUsage(u);
    const ownUsage = toReportedUsage(record.ownUsage);
    return {
        id: record.id,
        type: record.type,
        description: record.description,
        status: record.status,
        depth: record.depth ?? 1,
        ...(record.parentAgentId !== undefined ? { parentAgentId: record.parentAgentId } : {}),
        ...(record.workflowId !== undefined ? { workflowId: record.workflowId } : {}),
        startedAt: record.startedAt,
        ...(record.completedAt !== undefined ? { completedAt: record.completedAt } : {}),
        durationMs: (record.completedAt ?? now) - record.startedAt,
        toolUses: record.toolUses,
        ...(record.result !== undefined ? { result: record.result } : {}),
        ...(record.error !== undefined ? { error: record.error } : {}),
        ...(record.structuredJson !== undefined ? { structuredJson: record.structuredJson } : {}),
        ...(record.sessionFile !== undefined ? { sessionFile: record.sessionFile } : {}),
        ...(total > 0 ? { tokens: { input: u.input, output: u.output, total } } : {}),
        ...(usage !== undefined ? { usage } : {}),
        ...(ownUsage !== undefined ? { ownUsage } : {}),
    };
}
