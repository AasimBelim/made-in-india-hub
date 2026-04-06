import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
interface ProfileContextType {
  refreshTrigger: number;
  triggerProfileRefresh: () => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider = ({ children }: { children: ReactNode }) => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerProfileRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  return (
    <ProfileContext.Provider value={{ refreshTrigger, triggerProfileRefresh }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};