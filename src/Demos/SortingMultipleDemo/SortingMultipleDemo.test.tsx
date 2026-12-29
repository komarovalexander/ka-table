import { fireEvent, render, screen } from '@testing-library/react';

import SortingMultipleDemo from './SortingMultipleDemo';

const getNames = (container: HTMLElement) => Array.from(container.querySelectorAll('tbody tr')).map((row) => row.children[2].textContent);

it('renders without crashing', () => {
    render(<SortingMultipleDemo />);
});

it('sorts by several columns, a click adds a column and the third one removes it', () => {
    const { container } = render(<SortingMultipleDemo />);
    const byFacultyAndScore = ['Mike Wazowski', 'Kurt Cobain', 'Anna Smith', 'Alex Brzowsky', 'Billi Bob', 'Tom Williams', 'Marshall Bruce', 'Sunny Fox'];
    expect(getNames(container)).toEqual(byFacultyAndScore);

    const name = screen.getByRole('button', { name: 'Name' });
    fireEvent.click(name);
    expect(getNames(container).slice(0, 3)).toEqual(['Mike Wazowski', 'Anna Smith', 'Kurt Cobain']);
    expect(name.closest('th')!.textContent).toContain('3');

    fireEvent.click(name);
    fireEvent.click(name);
    expect(getNames(container)).toEqual(byFacultyAndScore);
    expect(name.closest('th')!.getAttribute('aria-sort')).toBeNull();

    // without the first column the score becomes the first one
    fireEvent.click(screen.getByRole('button', { name: 'Faculty' }));
    fireEvent.click(screen.getByRole('button', { name: 'Faculty' }));
    expect(getNames(container).slice(0, 3)).toEqual(['Mike Wazowski', 'Alex Brzowsky', 'Marshall Bruce']);
    expect(screen.getByRole('button', { name: 'Score' }).closest('th')!.textContent).toContain('1');
});
