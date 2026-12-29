import App from './App';
import { render } from '@testing-library/react';

it('renders without crashing', () => {
    render(<App  />);
    // only the published site is counted
    expect(window.dataLayer).toBeUndefined();
    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
});
