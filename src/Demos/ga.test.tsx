// @vitest-environment jsdom
// @vitest-environment-options { "url": "https://komarovalexander.github.io/ka-table/?utm_source=test#/overview" }
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import App from '../App';

const base = 'https://komarovalexander.github.io/ka-table/';
const sent = () => (window.dataLayer ?? []).map((args) => Array.from(args as IArguments));
const pages = () => sent().filter(([command]) => command === 'set').map(([, params]) => params);
const events = (name: string) => sent().filter(([command, event]) => command === 'event' && event === name);

it('sends a page view for each opened demo', async () => {
    render(<App />);

    expect(document.head.querySelector('script[src="https://www.googletagmanager.com/gtag/js?id=G-11M4109YYH"]')).toBeTruthy();
    expect(sent()[1]).toEqual(['config', 'G-11M4109YYH', { send_page_view: false }]);
    expect(Object.prototype.toString.call(window.dataLayer![0])).toBe('[object Arguments]');
    expect(pages()).toEqual([
        { page_location: `${base}overview?utm_source=test`, page_referrer: '', page_title: 'Basics' },
    ]);
    expect(events('page_view')).toHaveLength(1);

    act(() => { window.location.hash = '#/sorting-modes'; });
    await waitFor(() => expect(pages()).toHaveLength(2));
    expect(pages()[1]).toEqual({
        page_location: `${base}sorting-modes?utm_source=test`,
        page_referrer: `${base}overview?utm_source=test`,
        page_title: 'Sorting Modes',
    });
    expect(events('page_view')).toHaveLength(2);

    fireEvent.mouseDown(screen.getByText('Open in Online Editor'));
    expect(events('open_example')).toEqual([['event', 'open_example', { demo: '/sorting-modes' }]]);
});
