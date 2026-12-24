import parentApp from './parent-app';
import teacherApp from './teacher-app';
import frontDesk from './front-desk';
import adminPanel from './admin-panel';

// Display order in the launcher and domain switcher.
export default [adminPanel, frontDesk, teacherApp, parentApp];
