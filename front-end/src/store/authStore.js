import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,       // { id, name, email }
      token: null,      // JWT string
      role: null,       // "officer" | "judge" | "victim" | "admin"
      
      login: (data) => set({ 
        user: data.user, 
        token: data.token, 
        role: data.role 
      }),
      
      logout: () => {
        set({ 
          user: null, 
          token: null, 
          role: null 
        });
        // Redirect will be handled by the component/interceptor using this store
      },
    }),
    {
      name: 'ccirms-auth-storage',
    }
  )
);
