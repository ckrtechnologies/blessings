import { createContext, useContext } from 'react';
// Provided by the workbench; read by domains through shared hooks only.
export const ProtoContext = createContext({ screenState: 'default', preset: null, role: null, viewport: 1440 });
export const useProto = () => useContext(ProtoContext);
