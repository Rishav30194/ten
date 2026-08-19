import './style.css';
import { boot } from './app';
import { registerUpdatePrompt } from './lib/updates';

const root = document.getElementById('app');
if (!root) throw new Error('#app is missing from index.html');

boot(root);
registerUpdatePrompt();
