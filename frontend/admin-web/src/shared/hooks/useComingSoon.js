import { createContext, useContext } from 'react';
export const ComingSoonContext = createContext(() => {});
// Call with { title, phase, note } to open the "Coming soon" sheet/modal of the current domain.
export default function useComingSoon() { return useContext(ComingSoonContext); }
