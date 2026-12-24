import { createContext, useContext } from 'react';

export const DalPazienteCtx = createContext(null);
export const useDalPaziente = () => useContext(DalPazienteCtx);
