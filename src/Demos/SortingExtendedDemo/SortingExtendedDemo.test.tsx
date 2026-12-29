import { fireEvent, render, screen } from '@testing-library/react';

import SortingExtendedDemo from './SortingExtendedDemo';

const getScores = (container: HTMLElement) => Array.from(container.querySelectorAll('tbody tr')).map((row) => row.children[1].textContent);

it('renders without crashing', () => {
    render(<SortingExtendedDemo />);
});

it('keeps the passed rows first in both directions', () => {
    const { container } = render(<SortingExtendedDemo />);
    expect(getScores(container)).toEqual(['75', '77', '80', '33', '45', '55']);
    fireEvent.click(screen.getByRole('button', { name: 'Score' }));
    expect(getScores(container)).toEqual(['80', '77', '75', '55', '45', '33']);
});
