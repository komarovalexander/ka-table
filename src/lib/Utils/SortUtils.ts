import { SortDirection, SortingMode } from '../enums';

import { Column } from '../Models/Column';
import { SortFunc } from '../types';
import { getValueByColumn } from './DataUtils';

export const sortColumns = (columns: Column[]) => {
    return columns.filter(c => c.sortDirection).sort((a, b) => {
        if (a.sortIndex === b.sortIndex){
            return 0;
        }
        if (!a.sortIndex){
            return -1;
        }
        if (!b.sortIndex){
            return 1;
        }
        if (a.sortIndex < b.sortIndex){
            return -1;
        }
        return 1;
    });
}

type RowComparator<TData> = (rowDataA: TData, rowDataB: TData) => number;

export const sortData = <TData>(columns: Column[], data: TData[], sort?: SortFunc<TData>, isMultiple: boolean = false): TData[] => {
    const sortedColumns = isMultiple ? sortColumns(columns) : columns.filter((c) => c.sortDirection).slice(0, 1);
    if (!sortedColumns.length) { return data; }
    const comparators = sortedColumns.map((column) => getRowComparator(column, sort));
    return [...data].sort((rowDataA, rowDataB) => {
        for (const compare of comparators) {
            const result = compare(rowDataA, rowDataB);
            // the next column orders only the rows which are equal in the previous ones
            if (result) { return result; }
        }
        return 0;
    });
};

const getRowComparator = <TData>(column: Column, sort?: SortFunc<TData>): RowComparator<TData> => {
    const customSort = sort && sort({ column });
    if (customSort) {
        // the comparator gets the rows too
        return (rowDataA, rowDataB) => customSort(getValueByColumn(rowDataA, column), getValueByColumn(rowDataB, column), rowDataA, rowDataB);
    }
    const direction = column.sortDirection === SortDirection.Ascend ? 1 : -1;
    return (rowDataA, rowDataB) => direction * compareValues(getValueByColumn(rowDataA, column), getValueByColumn(rowDataB, column));
};

// returns 0 for all equal values (dates, strings in a different case, null and undefined): the next sorted column orders their rows
const compareValues = (a: unknown, b: unknown): number => {
    if (a === b) {
        return 0;
    }
    if (a == null) {
        return b == null ? 0 : -1;
    }
    if (b == null) {
        return 1;
    }
    const isText = typeof a === 'string' && typeof b === 'string';
    const aValue = isText ? a.toLowerCase() : a;
    const bValue = isText ? b.toLowerCase() : b;
    return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
};

export const isTripleStateSorting = (sortingMode: SortingMode) =>
    sortingMode === SortingMode.MultipleTripleState
  || sortingMode === SortingMode.MultipleTripleStateRemote
  || sortingMode === SortingMode.SingleTripleState
  || sortingMode === SortingMode.SingleTripleStateRemote;

export const isMultipleSorting = (sortingMode: SortingMode) =>
    sortingMode === SortingMode.Multiple
  || sortingMode === SortingMode.MultipleTripleState
  || sortingMode === SortingMode.MultipleRemote
  || sortingMode === SortingMode.MultipleTripleStateRemote;

export const isRemoteSorting =  (sortingMode: SortingMode) =>
    sortingMode === SortingMode.SingleRemote
  || sortingMode === SortingMode.MultipleTripleStateRemote
  || sortingMode === SortingMode.SingleTripleStateRemote
  || sortingMode === SortingMode.MultipleRemote;

export const isSortingEnabled = (sortingMode: SortingMode, column?: Column) =>
    sortingMode !== SortingMode.None && column?.isSortable !== false;

// aria-sort is set only for the sorted columns, sortable columns are recognized by their buttons
export const getAriaSort = (sortingMode: SortingMode, column: Column): 'ascending' | 'descending' | undefined => {
    if (!isSortingEnabled(sortingMode, column) || !column.sortDirection) {
        return undefined;
    }
    return column.sortDirection === SortDirection.Ascend ? 'ascending' : 'descending';
};
