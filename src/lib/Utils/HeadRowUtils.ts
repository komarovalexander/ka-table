import { SortDirection, SortingMode } from '../enums';
import { isMultipleSorting, isTripleStateSorting, sortColumns } from './SortUtils';

import { Column } from '../Models/Column';
import defaultOptions from '../defaultOptions';

export const getHeadCellClassName = (sortingMode: SortingMode, isGrouped?: boolean) => `${defaultOptions.css.theadCell} ${defaultOptions.css.theadCellHeight} ${defaultOptions.css.theadFixed} ${defaultOptions.css.theadBackground} ${isGrouped ? 'ka-thead-grouped-cell' : ''}`

export const getUpdatedSortedColumns = (
    columns: Column[],
    columnKey: string,
    sortingMode: SortingMode,
) => {
    const newColumns = columns.map(c => ({...c}));
    const curentColumn = newColumns.find((c) => c.key === columnKey);
    if (curentColumn){
        let nextSortDirection: SortDirection | undefined = getNextSortDirection(curentColumn.sortDirection);
        if (isTripleStateSorting(sortingMode)
      && curentColumn.sortDirection
      && nextSortDirection === defaultOptions.columnSortDirection) {
            nextSortDirection = undefined;
        }
        if (!isMultipleSorting(sortingMode)) {
            newColumns.forEach(c => {
                delete c.sortDirection;
                delete c.sortIndex;
            });
        }

        if (nextSortDirection){
            const isSorted = !!curentColumn.sortDirection;
            curentColumn.sortDirection = nextSortDirection;

            // a column which is already sorted keeps its priority, also when it has no sortIndex
            if (isMultipleSorting(sortingMode) && !isSorted && !curentColumn.sortIndex) {
                // after all the sorted columns, their indexes may have gaps
                curentColumn.sortIndex = Math.max(...newColumns.map(c => (c.sortDirection && c.sortIndex) || 0)) + 1;
            }
        } else {
            delete curentColumn.sortDirection;
            delete curentColumn.sortIndex;
        }

        if (isMultipleSorting(sortingMode)) {
            const sortedColumns = sortColumns(newColumns);
            sortedColumns.forEach((c, i) => {
                c.sortIndex = i + 1;
            });
        }
    }
    return newColumns;
};

export const getNextSortDirection = (
    previousSortdirection?: SortDirection): SortDirection => {
    let nextSortDirection;
    if (previousSortdirection) {
        nextSortDirection = previousSortdirection === SortDirection.Ascend
            ? SortDirection.Descend : SortDirection.Ascend;
    } else {
        nextSortDirection = defaultOptions.columnSortDirection;
    }
    return nextSortDirection;
};
