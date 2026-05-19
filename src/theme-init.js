import { applyThemeToDocument } from './lib/theme.js';

applyThemeToDocument(localStorage.getItem('theme') || 'system');
