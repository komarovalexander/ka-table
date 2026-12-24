import KeyboardNavigationDemo from './KeyboardNavigationDemo';
import { act, fireEvent, render, screen } from '@testing-library/react';

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

afterEach(() => {
    if (originalClipboard) {
        Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
        Reflect.deleteProperty(navigator, 'clipboard');
    }
});

it('renders without crashing', () => {
    render(<KeyboardNavigationDemo />);
    expect(screen.queryByText(/Copied:/)).toBeNull();
});

it('shows the copied cell text in the caption', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<KeyboardNavigationDemo />);
    const cell = screen.getByText('column:4 row:2').closest('td')!;
    act(() => cell.focus());
    fireEvent.keyDown(cell, { key: 'c', ctrlKey: true });
    expect(await screen.findByText('Copied: column:4 row:2')).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith('column:4 row:2');
});
