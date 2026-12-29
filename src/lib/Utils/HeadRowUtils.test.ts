import { DataType, SortDirection, SortingMode } from '../enums';
import { Column } from '../Models/Column';
import { getNextSortDirection, getUpdatedSortedColumns } from './HeadRowUtils';

const columns: Column[] = [
    { key: 'id', title: 'Id', dataType: DataType.String, sortDirection: SortDirection.Descend },
    { key: 'column', title: 'Column 1', dataType: DataType.String, sortDirection: SortDirection.Ascend },
    { key: 'column2', dataType: DataType.String, title: 'Column 2' },
];

describe('sortUtilsClickHandler', () => {
    it('should not change original data', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[0].key, SortingMode.None);
        expect(columns[0].sortDirection).toBe(SortDirection.Descend);
        expect(sortedColumns).not.toBe(columns);
        expect(sortedColumns[0]).not.toBe(columns[0]);
    });

    it('should change sortDirection to Ascend', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[0].key, SortingMode.None);
        expect(sortedColumns[0].sortDirection).toBe(SortDirection.Ascend);
    });

    it('should change sortDirection to Descend', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[1].key, SortingMode.None);
        expect(sortedColumns[1].sortDirection).toBe(SortDirection.Descend);
    });

    it('should change default sortDirection to Ascend', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[2].key, SortingMode.None);
        expect(sortedColumns[2].sortDirection).toBe(SortDirection.Ascend);
    });

    it('should not clear sortDirection in case of multiple', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[2].key, SortingMode.MultipleTripleStateRemote);
        expect(sortedColumns[0].sortDirection).toBe(SortDirection.Descend);
        expect(sortedColumns[1].sortDirection).toBe(SortDirection.Ascend);
        expect(sortedColumns[2].sortDirection).toBe(SortDirection.Ascend);
    });

    it('should set undefined sortDirection in case of multiple', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[0].key, SortingMode.MultipleTripleStateRemote);
        expect(sortedColumns[0].sortDirection).toBeUndefined();
        expect(sortedColumns[1].sortDirection).toBe(SortDirection.Ascend);
        expect(sortedColumns[2].sortDirection).toBeUndefined();
    });

    it('should set undefined sortDirection in case of SingleTripleState', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[0].key, SortingMode.SingleTripleState);
        expect(sortedColumns[0].sortDirection).toBeUndefined();
        expect(sortedColumns[1].sortDirection).toBeUndefined();
        expect(sortedColumns[2].sortDirection).toBeUndefined();
    });

    it('should delete previous in case of single', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[2].key, SortingMode.Single);
        expect(sortedColumns).toMatchSnapshot();
    });

    it('should set sortingIndexes in case of multiple', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, columns[2].key, SortingMode.MultipleTripleStateRemote);
        expect(sortedColumns).toMatchSnapshot();
    });

    it('should set sortingIndexes in case of multiple and all columns have sort index', () => {
        const copyColumns = columns.map((c, i) => ({ ...c, sortIndex: i + 1 }));
        const sortedColumns = getUpdatedSortedColumns(copyColumns, copyColumns[2].key, SortingMode.MultipleTripleStateRemote);
        expect(sortedColumns).toMatchSnapshot();
    });

    it('keeps the priority of a sorted column without sortIndex when its direction changes', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, 'id', SortingMode.Multiple);
        expect(sortedColumns.map((c) => [c.sortDirection, c.sortIndex])).toEqual([
            [SortDirection.Ascend, 1], [SortDirection.Ascend, 2], [undefined, undefined],
        ]);
    });

    it('changes nothing for an unknown column', () => {
        expect(getUpdatedSortedColumns(columns, 'unknown', SortingMode.Multiple)).toEqual(columns);
    });

    it('adds a column after the sorted ones when their indexes have gaps', () => {
        const copyColumns = [{ ...columns[0], sortIndex: 10 }, { ...columns[1], sortIndex: 20 }, columns[2]];
        const sortedColumns = getUpdatedSortedColumns(copyColumns, 'column2', SortingMode.Multiple);
        expect(sortedColumns.map((c) => c.sortIndex)).toEqual([1, 2, 3]);
    });

    it('removes a column from the sorted ones by the third click in MultipleTripleState', () => {
        const sortedColumns = getUpdatedSortedColumns(columns, 'id', SortingMode.MultipleTripleState);
        expect(sortedColumns.map((c) => c.sortIndex)).toEqual([undefined, 1, undefined]);
        expect(sortedColumns[0].sortDirection).toBeUndefined();
    });

    describe('getColumnWithUpdatedSortDirection', () => {
        it('Descend -> Ascend', () => {
            const sortDirection = getNextSortDirection(SortDirection.Descend);
            expect(sortDirection).toBe(SortDirection.Ascend);
        });
        it('Ascend -> Descend', () => {
            const sortDirection = getNextSortDirection(SortDirection.Ascend);
            expect(sortDirection).toBe(SortDirection.Descend);
        });
        it('? -> Ascend', () => {
            const sortDirection = getNextSortDirection();
            expect(sortDirection).toBe(SortDirection.Ascend);
        });
    });
});
