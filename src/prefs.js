// 앱 전역 설정(자금 조건 S) 공유용 컨텍스트
import { createContext, useContext } from 'react';
export const SettingsCtx = createContext({ S: {}, setS: () => {} });
export const useSettings = () => useContext(SettingsCtx);
