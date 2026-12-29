import { DataType, SortDirection, SortingMode } from '../enums';
import {
    isMultipleSorting,
    isRemoteSorting,
    isSortingEnabled,
    isTripleStateSorting,
    sortColumns,
    sortData,
} from './SortUtils';

import { Column } from '../Models/Column';
import { SortFunc } from '../types';

const data = [
    { column: 1, id: 1 },
    { column: null, id: 6 },
    { column: 3, id: 2 },
    { column: 2, id: 3 },
    { column: 3, id: 4 },
    { column: 3, id: 5 },
    { column: null, id: 7 },
];

const columns: Column[] = [
    { key: 'id', title: 'Id', dataType: DataType.String },
    { key: 'column', title: 'Column 1', sortDirection: SortDirection.Descend, dataType: DataType.String },
];

describe('sortData', () => {
    describe('strings', () => {
        it('should be case insensitive', () => {
            const stringData = [
                { column: 'A', id: 1 },
                { column: null, id: 6 },
                { column: 'a', id: 2 },
                { column: 'Bb', id: 3 },
                { column: 'cC', id: 4 },
                { column: 'aa', id: 5 },
                { column: null, id: 7 },
            ];
            const newData = sortData(columns, stringData);
            expect(newData).toMatchSnapshot();
        });
    });
    it('should not change original data', () => {
        const newData = sortData(columns, data);
        expect(newData).not.toBe(data);
    });

    it('should be sorted by Descend', () => {
        const newData = sortData(columns, data);
        expect(newData).toMatchSnapshot();
    });

    it('should be sorted by Ascend', () => {
        const columns2 = [
            { key: 'column', title: 'Column 1', sortDirection: SortDirection.Ascend, dataType: DataType.String },
        ];
        const newData = sortData(columns2, data);
        expect(newData).toMatchSnapshot();
    });

    it('Custom logic', () => {
        const newData = sortData(columns, data, ({ column }) => {
            if (column.key === 'column') {
                return (a: unknown) => a === 3 ? -1 : 0;
            }
        });
        expect(newData).toMatchSnapshot();
    });

    it('gets the rows in the comparator (#477)', () => {
        const comparedValues: unknown[][] = [];
        const newData = sortData(columns, data, ({ column }) => {
            if (column.key === 'column') {
                return (valueA, valueB, rowDataA, rowDataB) => {
                    comparedValues.push([valueA, rowDataA.column], [valueB, rowDataB.column]);
                    // the ids of the rows in the reverse order
                    return rowDataB.id - rowDataA.id;
                };
            }
        });
        expect(newData.map((row) => row.id)).toEqual([7, 6, 5, 4, 3, 2, 1]);
        // the values are the ones of the rows
        expect(comparedValues.every(([value, rowValue]) => value === rowValue)).toBe(true);
    });

    it('takes a comparator which returns any number, e.g. Intl.Collator().compare', () => {
        const stringData = [{ column: 'b', id: 1 }, { column: 'B', id: 2 }, { column: 'a', id: 3 }];
        const newData = sortData(columns, stringData, () => new Intl.Collator('en').compare);
        expect(newData.map((row) => row.column)).toEqual(['a', 'b', 'B']);
    });
});

describe('sortData by several columns', () => {
    const rows = [
        { id: 1, team: 'b', score: 2, date: new Date(2026, 1, 1) },
        { id: 2, team: 'A', score: 1, date: new Date(2026, 1, 2) },
        { id: 3, team: 'B', score: 3, date: new Date(2026, 1, 1) },
        { id: 4, team: 'a', score: 3, date: new Date(2026, 1, 2) },
        { id: 5, team: null, score: 1, date: null },
        { id: 6, team: undefined, score: 2, date: undefined },
    ];
    const getIds = (sortedColumns: Column[], isMultiple = true) => sortData(sortedColumns, rows, undefined, isMultiple).map((row) => row.id);

    it('orders the equal rows by the next column, the case of the strings is ignored', () => {
        expect(getIds([
            { key: 'team', sortDirection: SortDirection.Ascend, sortIndex: 1 },
            { key: 'score', sortDirection: SortDirection.Descend, sortIndex: 2 },
        ])).toEqual([6, 5, 4, 2, 3, 1]);
    });

    it('takes the priority from sortIndex, not from the order of the columns', () => {
        expect(getIds([
            { key: 'team', sortDirection: SortDirection.Ascend, sortIndex: 2 },
            { key: 'score', sortDirection: SortDirection.Descend, sortIndex: 1 },
        ])).toEqual([4, 3, 6, 1, 5, 2]);
    });

    it('takes the priority from the order of the columns without sortIndex', () => {
        expect(getIds([
            { key: 'team', sortDirection: SortDirection.Descend },
            { key: 'score', sortDirection: SortDirection.Ascend },
        ])).toEqual([1, 3, 2, 4, 5, 6]);
    });

    it('treats the same dates as equal', () => {
        expect(getIds([
            { key: 'date', sortDirection: SortDirection.Descend, sortIndex: 1 },
            { key: 'score', sortDirection: SortDirection.Descend, sortIndex: 2 },
        ])).toEqual([4, 2, 3, 1, 6, 5]);
    });

    it('uses the custom comparator only for its column', () => {
        const sort = vi.fn<SortFunc<typeof rows[number]>>(({ column }) => {
            if (column.key === 'team') {
                return (a: unknown, b: unknown) => Number(b == null) - Number(a == null);
            }
        });
        const newData = sortData([
            { key: 'team', sortDirection: SortDirection.Ascend, sortIndex: 1 },
            { key: 'score', sortDirection: SortDirection.Ascend, sortIndex: 2 },
        ], rows, sort, true);
        expect(newData.map((row) => row.id)).toEqual([5, 6, 2, 1, 3, 4]);
        expect(sort).toHaveBeenCalledTimes(2);
    });

    it('sorts by the first sorted column only in the single modes', () => {
        const sortedColumns = [
            { key: 'score', sortDirection: SortDirection.Ascend, sortIndex: 2 },
            { key: 'team', sortDirection: SortDirection.Ascend, sortIndex: 1 },
        ];
        expect(getIds(sortedColumns, false)).toEqual([2, 5, 1, 6, 3, 4]);
    });
});

it('isTripleStateSorting', () => {
    expect(isTripleStateSorting(SortingMode.None)).toBeFalsy();
    expect(isTripleStateSorting(SortingMode.Single)).toBeFalsy();
    expect(isTripleStateSorting(SortingMode.SingleTripleState)).toBeTruthy();
    expect(isTripleStateSorting(SortingMode.SingleRemote)).toBeFalsy();
    expect(isTripleStateSorting(SortingMode.SingleTripleStateRemote)).toBeTruthy();
    expect(isTripleStateSorting(SortingMode.MultipleTripleStateRemote)).toBeTruthy();
    expect(isTripleStateSorting(SortingMode.MultipleTripleState)).toBeTruthy();
    expect(isTripleStateSorting(SortingMode.Multiple)).toBeFalsy();
});

it('isMultipleSorting', () => {
    expect(isMultipleSorting(SortingMode.None)).toBeFalsy();
    expect(isMultipleSorting(SortingMode.Single)).toBeFalsy();
    expect(isMultipleSorting(SortingMode.SingleTripleState)).toBeFalsy();
    expect(isMultipleSorting(SortingMode.SingleRemote)).toBeFalsy();
    expect(isMultipleSorting(SortingMode.SingleTripleStateRemote)).toBeFalsy();
    expect(isMultipleSorting(SortingMode.MultipleTripleStateRemote)).toBeTruthy();
    expect(isMultipleSorting(SortingMode.MultipleTripleState)).toBeTruthy();
    expect(isMultipleSorting(SortingMode.Multiple)).toBeTruthy();
});

it('isRemoteSorting', () => {
    expect(isRemoteSorting(SortingMode.None)).toBeFalsy();
    expect(isRemoteSorting(SortingMode.Single)).toBeFalsy();
    expect(isRemoteSorting(SortingMode.SingleTripleState)).toBeFalsy();
    expect(isRemoteSorting(SortingMode.SingleRemote)).toBeTruthy();
    expect(isRemoteSorting(SortingMode.SingleTripleStateRemote)).toBeTruthy();
    expect(isRemoteSorting(SortingMode.MultipleTripleStateRemote)).toBeTruthy();
    expect(isRemoteSorting(SortingMode.MultipleTripleState)).toBeFalsy();
    expect(isRemoteSorting(SortingMode.Multiple)).toBeFalsy();
});

it('isSortingEnabled', () => {
    expect(isSortingEnabled(SortingMode.None)).toBeFalsy();
    expect(isSortingEnabled(SortingMode.Single)).toBeTruthy();
    expect(isSortingEnabled(SortingMode.SingleTripleState)).toBeTruthy();
    expect(isSortingEnabled(SortingMode.SingleRemote)).toBeTruthy();
    expect(isSortingEnabled(SortingMode.SingleTripleStateRemote)).toBeTruthy();
    expect(isSortingEnabled(SortingMode.MultipleTripleStateRemote)).toBeTruthy();
});

it('isSortingEnabled column.isSortable', () => {
    expect(isSortingEnabled(SortingMode.Single, { isSortable: false } as Column)).toBeFalsy();
    expect(isSortingEnabled(SortingMode.Single, { isSortable: true } as Column)).toBeTruthy();
});


it('sortColumns', () => {
    const newData = sortColumns([{
        key: '1',
        sortDirection: SortDirection.Ascend,
        sortIndex: 1
    }, {
        key: '4',
        sortDirection: SortDirection.Descend,
    }, {
        key: '7',
        sortDirection: SortDirection.Descend,
    },  {
        key: '2',
        sortDirection: SortDirection.Descend,
        sortIndex: 2
    },  {
        key: '9',
        sortDirection: SortDirection.Descend,
        sortIndex: 9
    }, {
        key: '3',
        sortDirection: SortDirection.Descend,
        sortIndex: 3
    }, {
        key: '6',
    }, {
        key: '5',
    }]);
    expect(newData).toMatchSnapshot();
});
