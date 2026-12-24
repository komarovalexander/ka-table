import { EditingMode, SortingMode } from '../../enums';
import { IKaTableProps, ITableInstance, Table } from '../..';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import axe from 'axe-core';
import { copyCell } from '../../actionCreators';
import { OnDispatchFunc } from '../../types';
import { useTable } from '../../hooks/UseTable';

const createData = (count: number) => Array.from({ length: count }, (_, index) => ({
    id: index, name: `name ${index}`, city: `city ${index}`, group: index < 2 ? 'a' : 'b', parentId: index === 0 ? null : 0,
}));
const columns = [{ key: 'name', title: 'Name' }, { key: 'city', title: 'City' }];
type Row = ReturnType<typeof createData>[number];
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

const mockClipboard = () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    return writeText;
};

const setup = (tableProps: Partial<IKaTableProps<Row>> = {}, onDispatch?: OnDispatchFunc<Row>) => {
    let table: ITableInstance<Row>;
    const props: IKaTableProps<Row> = { columns, data: createData(5), rowKeyField: 'id', ...tableProps };
    const TableWithInstance = () => {
        table = useTable<Row>({ onDispatch });
        return <Table table={table} {...props} />;
    };
    const result = render(<TableWithInstance />);
    const getCell = (text: string) => screen.getByText(text).closest('td')!;
    const focusCell = (text: string) => act(() => getCell(text).focus());
    const press = (key: string, options = {}) => {
        fireEvent.keyDown(document.activeElement!, { key, ...options });
        fireEvent.keyUp(document.activeElement!, { key, ...options });
    };
    const getFocusedText = () => document.activeElement?.textContent;
    return { ...result, focusCell, getCell, getFocusedText, press, table: () => table };
};

describe('keyboardNavigation', () => {
    afterEach(() => {
        if (originalClipboard) {
            Object.defineProperty(navigator, 'clipboard', originalClipboard);
        } else {
            Reflect.deleteProperty(navigator, 'clipboard');
        }
    });

    it('is enabled by default: the table is a grid with a single stop of Tab', () => {
        const { container } = setup();
        expect(container.querySelector('table')!.getAttribute('role')).toBe('grid');
        const tabStops = container.querySelectorAll('tbody td[tabindex="0"]');
        expect(Array.from(tabStops).map((cell) => cell.textContent)).toEqual(['name 0']);
        expect(container.querySelectorAll('tbody td[tabindex="-1"]').length).toBe(9);
    });
    it('is turned off by keyboardNavigation: false', () => {
        const { container } = setup({ keyboardNavigation: false });
        expect(container.querySelector('table')!.getAttribute('role')).toBeNull();
        expect(container.querySelectorAll('td[tabindex]').length).toBe(0);
    });
    it('makes the cell focused by a click or Tab', () => {
        const { focusCell, getCell, table } = setup();
        focusCell('city 2');
        expect(table().props.focused).toEqual({ cell: { columnKey: 'city', rowKeyValue: 2 } });
        expect(getCell('city 2').tabIndex).toBe(0);
        expect(getCell('name 0').tabIndex).toBe(-1);
    });
    it('moves the focus by the arrows, Home and End', () => {
        const { focusCell, getFocusedText, press, table } = setup();
        focusCell('name 1');
        press('ArrowRight');
        expect(getFocusedText()).toBe('city 1');
        expect(table().props.focused).toEqual({ cell: { columnKey: 'city', rowKeyValue: 1 } });
        press('ArrowRight');
        expect(getFocusedText()).toBe('city 1');
        press('ArrowDown');
        expect(getFocusedText()).toBe('city 2');
        press('ArrowLeft');
        expect(getFocusedText()).toBe('name 2');
        press('ArrowUp');
        expect(getFocusedText()).toBe('name 1');
        press('ArrowDown', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 4');
        press('ArrowUp', { metaKey: true });
        expect(getFocusedText()).toBe('name 0');
        press('End');
        expect(getFocusedText()).toBe('city 0');
        press('Home');
        expect(getFocusedText()).toBe('name 0');
        press('End', { ctrlKey: true });
        expect(getFocusedText()).toBe('city 4');
        press('Home', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 0');
    });
    it('moves the Tab stop with the focus', () => {
        const { focusCell, getCell, press } = setup();
        focusCell('name 0');
        press('ArrowDown');
        expect(getCell('name 1').tabIndex).toBe(0);
        expect(getCell('name 0').tabIndex).toBe(-1);
    });
    it('does not take the focus when the table is rendered with a focused cell', () => {
        const { getCell } = setup({ focused: { cell: { columnKey: 'city', rowKeyValue: 3 } } });
        expect(document.activeElement).toBe(document.body);
        expect(getCell('city 3').tabIndex).toBe(0);
        expect(getCell('name 0').tabIndex).toBe(-1);
    });
    it('skips hidden columns and moves through the group rows', () => {
        const { container, focusCell, getFocusedText, press, table } = setup({
            columns: [{ key: 'name' }, { key: 'id', visible: false }, { key: 'city' }, { key: 'group' }],
            groups: [{ columnKey: 'group' }],
        });
        const getTabStops = () => container.querySelectorAll('tbody [tabindex="0"]');
        // the first row is a group row
        expect(Array.from(getTabStops()).map((element) => element.textContent)).toEqual(['a']);
        focusCell('name 1');
        press('ArrowRight');
        expect(getFocusedText()).toBe('city 1');
        press('ArrowDown');
        expect(getFocusedText()).toBe('b');
        expect(table().props.focused).toEqual({ group: ['b'] });
        expect(getTabStops().length).toBe(1);
        // the focus returns to the column of the last focused cell
        press('ArrowDown');
        expect(getFocusedText()).toBe('city 2');
        press('ArrowUp');
        press('ArrowUp');
        expect(getFocusedText()).toBe('city 1');
    });
    it('expands and collapses a group row by Enter, Space and the arrows Left and Right', () => {
        const { container, focusCell, getFocusedText, press } = setup({ columns: [...columns, { key: 'group' }], groups: [{ columnKey: 'group' }] });
        const getRowsCount = () => container.querySelectorAll('tbody tr.ka-row').length;
        // the button is not a stop of Tab, the cell tells the state of the group
        expect(container.querySelector('.ka-icon-group-arrow')!.getAttribute('tabindex')).toBeNull();
        focusCell('a');
        expect(getFocusedText()).toBe('a');
        press('ArrowLeft');
        expect(getRowsCount()).toBe(3);
        expect(document.activeElement!.getAttribute('aria-expanded')).toBe('false');
        press('ArrowLeft');
        expect(getRowsCount()).toBe(3);
        press('ArrowRight');
        expect(getRowsCount()).toBe(5);
        press('Enter');
        expect(getRowsCount()).toBe(3);
        press(' ');
        expect(getRowsCount()).toBe(5);
        expect(getFocusedText()).toBe('a');
        press('End');
        expect(getFocusedText()).toBe('a');
        press('End', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 4');
        press('Home', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 0');
    });
    it('expands and collapses a tree row by Enter and Space on the cell of its arrow, F2 opens its editor', () => {
        const { container, focusCell, getFocusedText, press, table } = setup({ editingMode: EditingMode.Cell, treeGroupKeyField: 'parentId' });
        const getRowsCount = () => container.querySelectorAll('tbody tr.ka-row').length;
        expect(container.querySelector('table')!.getAttribute('role')).toBe('treegrid');
        expect(container.querySelectorAll('tbody [tabindex="0"]').length).toBe(1);
        focusCell('name 0');
        press('Enter');
        expect(getRowsCount()).toBe(1);
        expect(getFocusedText()).toBe('name 0');
        press(' ');
        expect(getRowsCount()).toBe(5);
        // Enter opens the editor of a cell without the arrow
        press('ArrowRight');
        press('Enter');
        expect(table().props.editableCells!.map((cell) => [cell.columnKey, cell.rowKeyValue])).toEqual([['city', 0]]);
        fireEvent.keyUp(document.activeElement!, { key: 'Escape', keyCode: 27 });
        press('ArrowLeft');
        press('F2');
        expect(table().props.editableCells!.map((cell) => [cell.columnKey, cell.rowKeyValue])).toEqual([['name', 0]]);
    });
    it('tells the levels of the rows of a tree and the states of the rows with children', () => {
        const { container } = setup({ treeGroupKeyField: 'parentId' });
        const rows = Array.from(container.querySelectorAll('tbody tr.ka-row'));
        expect(rows.map((row) => [row.getAttribute('aria-level'), row.getAttribute('aria-expanded')])).toEqual([
            ['1', 'true'], ['2', null], ['2', null], ['2', null], ['2', null],
        ]);
        // the arrow is not a stop of Tab
        expect(container.querySelector('.ka-icon-tree-arrow')!.getAttribute('tabindex')).toBeNull();
    });
    it('moves through the rows of a tree', () => {
        const { focusCell, getFocusedText, press } = setup({ treeGroupKeyField: 'parentId' });
        focusCell('name 0');
        press('ArrowDown');
        expect(getFocusedText()).toBe('name 1');
        press('ArrowDown', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 4');
    });
    it('changes the page by PageDown and PageUp', () => {
        const { focusCell, getFocusedText, press, table } = setup({ paging: { enabled: true, pageSize: 2 } });
        focusCell('city 1');
        press('PageDown');
        expect(table().props.paging!.pageIndex).toBe(1);
        expect(getFocusedText()).toBe('city 2');
        press('PageDown');
        press('PageDown');
        expect(table().props.paging!.pageIndex).toBe(2);
        expect(getFocusedText()).toBe('city 4');
        press('PageUp');
        expect(table().props.paging!.pageIndex).toBe(1);
        expect(getFocusedText()).toBe('city 2');
    });
    it('opens the editor by Enter and F2, the focus returns to the cell when the editor is closed', () => {
        const { focusCell, getCell, getFocusedText, press, table } = setup({ editingMode: EditingMode.Cell });
        focusCell('name 1');
        // the keyup of Enter which opens the editor doesn't go to the handlers of the page
        const windowKeyUp = vi.fn();
        window.addEventListener('keyup', windowKeyUp);
        press('Enter');
        window.removeEventListener('keyup', windowKeyUp);
        expect(windowKeyUp).not.toHaveBeenCalled();
        const input = document.activeElement as HTMLInputElement;
        expect(input.tagName).toBe('INPUT');
        expect(input.value).toBe('name 1');
        // the arrows move the caret in the editor
        fireEvent.keyDown(input, { key: 'ArrowRight' });
        expect(table().props.focused).toEqual({ cell: { columnKey: 'name', rowKeyValue: 1 } });

        fireEvent.change(input, { target: { value: 'changed' } });
        fireEvent.keyUp(input, { key: 'Escape', keyCode: 27 });
        expect(getFocusedText()).toBe('name 1');
        expect(document.activeElement).toBe(getCell('name 1'));

        press('F2');
        fireEvent.change(document.activeElement!, { target: { value: 'changed' } });
        fireEvent.keyUp(document.activeElement!, { key: 'Enter', keyCode: 13 });
        expect(getFocusedText()).toBe('changed');
        expect(table().props.data![1].name).toBe('changed');
    });
    it('does not open the editor of a column which is not editable', () => {
        const { focusCell, press, table } = setup({ columns: [{ ...columns[0], isEditable: false }, columns[1]], editingMode: EditingMode.Cell });
        focusCell('name 1');
        press('Enter');
        press('F2');
        expect(document.activeElement!.tagName).toBe('TD');
        expect(table().props.editableCells || []).toEqual([]);
    });
    it('copies the text shown in the focused cell by Ctrl+C and Cmd+C', () => {
        const writeText = mockClipboard();
        const { focusCell, press } = setup({ format: ({ value }) => <span>formatted {String(value)}</span> });
        focusCell('formatted name 1');
        press('c', { ctrlKey: true });
        expect(writeText).toHaveBeenCalledWith('formatted name 1');
        focusCell('formatted city 2');
        press('C', { metaKey: true });
        expect(writeText).toHaveBeenCalledWith('formatted city 2');
        expect(writeText).toHaveBeenCalledTimes(2);
    });
    it('dispatches CopyCell with the cell keys and copied text', async () => {
        mockClipboard();
        const onDispatch = vi.fn();
        const { focusCell, press } = setup({}, onDispatch);
        focusCell('name 1');
        press('c', { ctrlKey: true });
        await waitFor(() => {
            expect(onDispatch).toHaveBeenCalledWith(copyCell(1, 'name', 'name 1'), expect.any(Object), expect.any(Object));
        });
    });
    it('keeps copying inside an editor and handles a rejected clipboard write', () => {
        const writeText = mockClipboard().mockRejectedValue(new Error('Copying denied'));
        const { focusCell, press } = setup({ editingMode: EditingMode.Cell });
        focusCell('name 1');
        press('c', { ctrlKey: true });
        expect(writeText).toHaveBeenCalledWith('name 1');
        press('F2');
        expect(fireEvent.keyDown(document.activeElement!, { key: 'c', ctrlKey: true })).toBe(true);
        expect(writeText).toHaveBeenCalledTimes(1);
    });
    it('keeps the keys of the browser which are not used', () => {
        const { focusCell } = setup();
        focusCell('name 1');
        expect(fireEvent.keyDown(document.activeElement!, { key: 'c', ctrlKey: true })).toBe(true);
        expect(fireEvent.keyDown(document.activeElement!, { key: 'a', ctrlKey: true })).toBe(true);
        expect(fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })).toBe(false);
    });
    it('scrolls to the cell which is not rendered by the virtual scrolling', () => {
        const { focusCell, getFocusedText, press } = setup({
            data: createData(100),
            virtualScrolling: { enabled: true, itemHeight: 40, tbodyHeight: 200 },
        });
        focusCell('name 0');
        press('ArrowDown', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 99');
        press('ArrowUp', { ctrlKey: true });
        expect(getFocusedText()).toBe('name 0');
    });
    it('re-renders only the rows of the cells which lose and get the focus with memoizedRows', () => {
        let renderedRows = 0;
        const { focusCell, getFocusedText, press } = setup({
            childComponents: { dataRow: { elementAttributes: () => { renderedRows++; return {}; } } },
            memoizedRows: true,
        });
        focusCell('name 1');
        renderedRows = 0;
        press('ArrowDown');
        expect(getFocusedText()).toBe('name 2');
        expect(renderedRows).toBe(2);
    });
    it('keeps a ref of the cell customization', () => {
        const elements: HTMLElement[] = [];
        const { focusCell, getFocusedText, press } = setup({
            childComponents: { cell: { elementAttributes: () => ({ ref: (element: HTMLElement | null) => element && elements.push(element) }) } },
        });
        expect(elements.length).toBeGreaterThanOrEqual(10);
        focusCell('name 0');
        press('ArrowDown');
        expect(getFocusedText()).toBe('name 1');
    });
    it('has no violations found by axe', async () => {
        const { container } = setup({ editingMode: EditingMode.Cell, sortingMode: SortingMode.Single, paging: { enabled: true, pageSize: 2 } });
        const results = await axe.run(container, {
            // there is no layout in jsdom, a single table is not a page
            rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
        });
        expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.html).join(', ')}`)).toEqual([]);
    });
});
