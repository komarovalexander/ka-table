import { fireEvent, render, screen } from '@testing-library/react';

import SortingModesDemo from './SortingModesDemo';
import { SortingMode } from '../../lib/enums';

const renderDemo = (sortingMode?: SortingMode) => {
    const { container } = render(<SortingModesDemo />);
    if (sortingMode) {
        fireEvent.change(container.querySelector('select')!, { target: { value: sortingMode } });
    }
    const getNames = () => Array.from(container.querySelectorAll('tbody tr')).map((row) => row.children[0].textContent);
    const click = (title: string) => fireEvent.click(screen.getByRole('button', { name: title }));
    const getHeadCell = (title: string) => screen.getByRole('button', { name: title }).closest('th')!;
    return { click, getHeadCell, getNames };
};
const byFacultyAndScore = ['Mike Wazowski', 'Kurt Cobain', 'Anna Smith', 'Alex Brzowsky', 'Billi Bob', 'Tom Williams', 'Marshall Bruce', 'Sunny Fox'];

it('renders without crashing', () => {
    render(<SortingModesDemo />);
});

it('sorts by one column in the Single mode', () => {
    const { click, getHeadCell, getNames } = renderDemo();
    expect(getNames().slice(0, 3)).toEqual(['Sunny Fox', 'Tom Williams', 'Billi Bob']);
    click('Name');
    expect(getNames().slice(0, 3)).toEqual(['Alex Brzowsky', 'Anna Smith', 'Billi Bob']);
    expect(getHeadCell('Score').getAttribute('aria-sort')).toBeNull();
});

it('sorts by several columns, a click adds a column and the third one removes it', () => {
    const { click, getHeadCell, getNames } = renderDemo(SortingMode.MultipleTripleState);
    expect(getNames()).toEqual(byFacultyAndScore);
    expect(getHeadCell('Faculty').textContent).toBe('Faculty1');
    expect(getHeadCell('Score').textContent).toBe('Score2');

    click('Name');
    expect(getNames().slice(0, 3)).toEqual(['Mike Wazowski', 'Anna Smith', 'Kurt Cobain']);
    expect(getHeadCell('Name').textContent).toBe('Name3');

    click('Name');
    click('Name');
    expect(getNames()).toEqual(byFacultyAndScore);
    expect(getHeadCell('Name').getAttribute('aria-sort')).toBeNull();

    // without the first column the score becomes the first one
    click('Faculty');
    click('Faculty');
    expect(getNames().slice(0, 3)).toEqual(['Mike Wazowski', 'Alex Brzowsky', 'Marshall Bruce']);
    expect(getHeadCell('Score').textContent).toBe('Score1');
});

it('only changes the direction of a sorted column in the Multiple mode', () => {
    const { click, getHeadCell, getNames } = renderDemo(SortingMode.Multiple);
    click('Faculty');
    click('Faculty');
    expect(getHeadCell('Faculty').textContent).toBe('Faculty1');
    expect(getNames()).toEqual(byFacultyAndScore);
});
