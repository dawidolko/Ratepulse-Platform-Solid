/**
 * Entry point: loads the fonts and styles, clears the prerendered fallback
 * content and mounts the app for the current page.
 */

import { render } from 'solid-js/web';
import { App } from './App.tsx';
import { watchSystemTheme } from './lib/theme.ts';
import './styles/fonts.css';
import './styles/app.css';

const root = document.getElementById('app');

if (root) {
  root.textContent = '';
  watchSystemTheme();
  render(() => <App />, root);
}
