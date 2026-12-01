import { render } from 'preact';
import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/latin-500.css';
import '@fontsource/montserrat/latin-600.css';
import '@fontsource/montserrat/latin-700.css';
import './styles.css';
import { App } from './app';

void navigator.storage?.persist?.();

render(<App />, document.getElementById('app')!);
