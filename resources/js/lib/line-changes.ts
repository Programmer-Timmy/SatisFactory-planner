import type { LinePayload } from '@/services/lines';

const LINE = ['name', 'is_active'];
const FIELDS = {
    goals: ['item_id', 'rate'],
    steps: ['recipe_id', 'rate', 'clock_speed', 'somersloops', 'is_built', 'is_tested'],
    extractors: ['item_id', 'building_id', 'purity', 'count', 'clock_speed'],
    extra_power: ['building_id', 'count', 'clock_speed'],
    imports: ['rate'],
};
const KINDS = Object.keys(FIELDS) as (keyof typeof FIELDS)[];
const LABELS = { goals: 'goal', steps: 'step', extractors: 'miner', extra_power: 'added machine', imports: 'input from another line' };

type Kind = keyof typeof FIELDS;
type Row = Record<string, unknown>;
type Rows = Record<Kind, Row[]>;

export type Refused = { kind: Kind | 'line'; row: Row; field?: string };
export type Skipped = Record<Kind | 'line', (Row & { field?: string; deleted?: boolean })[]>;
export type Lost = { base: LinePayload; sent: LinePayload };
export type LineChanges = Record<string, unknown>;

const rowsOf = (content: LinePayload) => content as unknown as Rows & Row;
const keysOf = (kind: Kind, row: Row): Row =>
    kind === 'imports' ? { exporting_line_id: row.exporting_line_id, item_id: row.item_id } : { uid: row.uid };
const keyOf = (kind: Kind, row: Row) => Object.values(keysOf(kind, row)).join(':');
const byKey = (kind: Kind, rows: Row[]) => new Map(rows.map((row) => [keyOf(kind, row), row]));
const pick = (row: Row, fields: string[]) => Object.fromEntries(fields.map((field) => [field, row[field]]));

const same = (a: unknown, b: unknown) => {
    if (typeof a === 'number' && typeof b === 'number') return Math.round(a * 10000) === Math.round(b * 10000);
    if (typeof a === 'string' && typeof b === 'string') return a.trim() === b.trim();

    return Object.is(a, b);
};

const changedFields = (from: Row, to: Row, fields: string[]) =>
    Object.fromEntries(fields.filter((field) => !same(from[field], to[field])).map((field) => [field, { old: from[field], value: to[field] }]));

export function diffLine(base: LinePayload, next: LinePayload): LineChanges | null {
    const changes: LineChanges = changedFields(rowsOf(base), rowsOf(next), LINE);

    for (const kind of KINDS) {
        const before = byKey(kind, rowsOf(base)[kind]);
        const after = byKey(kind, rowsOf(next)[kind]);
        const positioned = kind === 'goals' || kind === 'steps';
        const add: Row[] = [];
        const update: Row[] = [];

        for (const [position, [key, row]] of [...after].entries()) {
            const old = before.get(key);
            if (!old) {
                add.push({ ...keysOf(kind, row), ...pick(row, FIELDS[kind]), ...(positioned && { position }) });
                continue;
            }
            const fields = changedFields(old, row, FIELDS[kind]);
            if (Object.keys(fields).length) update.push({ ...keysOf(kind, row), ...fields });
        }

        const removed = [...before].filter(([key]) => !after.has(key)).map(([, row]) => (kind === 'imports' ? keysOf(kind, row) : row.uid));

        if (add.length || update.length || removed.length) changes[kind] = { add, update, delete: removed };
    }

    return Object.keys(changes).length ? changes : null;
}

function mergeRow(base: Row, local: Row, server: Row, fields: string[], sent: (Row | undefined)[]) {
    const nextBase = { ...base };
    let nextLocal = local;

    for (const field of fields) {
        const value = server[field];
        if (same(value, base[field])) continue;
        if (!sent.some((row) => row && same(row[field], value))) {
            if (same(local[field], base[field])) nextLocal = { ...nextLocal, [field]: value };
            else if (!same(local[field], value)) continue;
        }
        nextBase[field] = value;
    }

    return [nextBase, nextLocal] as const;
}

export function rebaseLine(base: LinePayload, local: LinePayload, server: LinePayload, lost: Lost[]) {
    const removed: Refused[] = [];
    const [nextBase, nextLocal] = mergeRow(
        rowsOf(base),
        rowsOf(local),
        rowsOf(server),
        LINE,
        lost.map((request) => rowsOf(request.sent)),
    ) as unknown as (Rows & Row)[];
    const merged = { base: { ...nextBase }, local: { ...nextLocal } };

    for (const kind of KINDS) {
        const known = byKey(kind, rowsOf(base)[kind]);
        const theirs = byKey(kind, rowsOf(server)[kind]);
        const mine = byKey(kind, rowsOf(local)[kind]);
        const sent = lost.map((request) => byKey(kind, rowsOf(request.sent)[kind]));
        const deleted = (key: string) => lost.some((request, i) => !sent[i].has(key) && byKey(kind, rowsOf(request.base)[kind]).has(key));
        const baseRows: Row[] = [];
        const localRows: Row[] = [];

        for (const [key, row] of mine) {
            const other = theirs.get(key);
            const sentRows = sent.map((rows) => rows.get(key));
            const before = known.get(key) ?? sentRows.find(Boolean) ?? (kind === 'imports' ? undefined : other);
            if (!other) {
                const old = known.get(key);
                if (!old || deleted(key)) localRows.push(row);
                else if (Object.keys(changedFields(old, row, FIELDS[kind])).length) removed.push({ kind, row });
            } else if (before) {
                const [nextRowBase, nextRow] = mergeRow(before, row, other, FIELDS[kind], sentRows);
                baseRows.push(nextRowBase);
                localRows.push(nextRow);
            } else {
                localRows.push(row);
            }
        }

        for (const [key, other] of theirs) {
            if (mine.has(key)) continue;
            const before = known.get(key) ?? sent.map((rows) => rows.get(key)).find(Boolean);
            baseRows.push(before ?? other);
            if (!before) localRows.push(other);
        }

        merged.base[kind] = baseRows;
        merged.local[kind] = localRows;
    }

    return { base: merged.base as unknown as LinePayload, local: merged.local as unknown as LinePayload, removed };
}

export function refusedOf(sent: LinePayload, server: LinePayload, skipped: Skipped, lost: Lost[]) {
    return (['line', ...KINDS] as const).flatMap((kind) =>
        skipped[kind].flatMap((skip): Refused[] => {
            const find = (content: LinePayload) => (kind === 'line' ? rowsOf(content) : byKey(kind, rowsOf(content)[kind]).get(keyOf(kind, skip)));
            const field = skip.deleted ? undefined : skip.field;
            const current = field ? find(server)?.[field] : undefined;
            if (field && lost.some((request) => find(request.sent) && same(find(request.sent)![field], current))) return [];

            return [{ kind, row: kind === 'line' ? {} : (find(sent) ?? skip), field }];
        }),
    );
}

type Names = Record<'recipe' | 'item' | 'building', Map<number, { name: string }>>;

export const describeRefused = (refused: Refused[], names: Names) =>
    [
        ...new Set(
            refused.map(({ kind, row, field }) => {
                if (kind === 'line') return field === 'name' ? 'line name' : 'active state';
                const name =
                    names.recipe.get(row.recipe_id as number)?.name ??
                    names.item.get(row.item_id as number)?.name ??
                    names.building.get(row.building_id as number)?.name;

                return `${name ?? ''} ${LABELS[kind]} (${field ? field.replace('_', ' ') : 'removed'})`.trim();
            }),
        ),
    ].join(', ');
