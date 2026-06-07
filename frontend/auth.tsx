import React, { createContext, useState, useContext, ReactNode } from 'react';
import { User } from './types';

type LoginCredentials = Pick<User, 'name' | 'password'>;
type SignupCredentials = Required<Omit<User, 'role'>>;

interface UserContextType {
  user: User | null;
  login: (credentials: LoginCredentials, rememberMe?: boolean) => Promise<User>;
  signup: (credentials: SignupCredentials) => Promise<User>;
  logout: () => void;
  updateUser: (data: { name: string; contact: string }) => Promise<User>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

// Helper function to get users from localStorage
const getStoredUsers = (): User[] => {
    const users = localStorage.getItem('krushiSetuUsers');
    return users ? JSON.parse(users) : [];
}

// Helper function to save users to localStorage
const setStoredUsers = (users: User[]) => {
    localStorage.setItem('krushiSetuUsers', JSON.stringify(users));
}

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    // Attempt to load user from localStorage first for persistence, then sessionStorage
    const savedUserLocal = localStorage.getItem('krushiSetuUser');
    if (savedUserLocal) return JSON.parse(savedUserLocal);

    const savedUserSession = sessionStorage.getItem('krushiSetuUser');
    return savedUserSession ? JSON.parse(savedUserSession) : null;
  });
  
  const ADMIN_USER = 'admin';
  const ADMIN_PASS = 'Admin@123';

  const login = async ({ name, password }: LoginCredentials, rememberMe: boolean = false): Promise<User> => {
    const storage = rememberMe ? localStorage : sessionStorage;
    
    // Check for admin login first
    if (name.toLowerCase() === ADMIN_USER && password === ADMIN_PASS) {
        const adminUser: User = {
            name: 'Admin',
            contact: 'admin@krushisetu.com',
            role: 'admin',
        };
        setUser(adminUser);
        storage.setItem('krushiSetuUser', JSON.stringify(adminUser));
        return adminUser;
    }

    // Existing user login logic
    const users = getStoredUsers();
    const foundUser = users.find(u => u.name.toLowerCase() === name.toLowerCase());

    if (foundUser && foundUser.password === password) {
      const userToLogin = { ...foundUser, role: foundUser.role || 'user' }; // Assign default role
      setUser(userToLogin);
      storage.setItem('krushiSetuUser', JSON.stringify(userToLogin));
      return userToLogin;
    } else {
      throw new Error('Invalid name or password.');
    }
  };
  
  const signup = async (userData: SignupCredentials): Promise<User> => {
    const users = getStoredUsers();
    
    if (userData.name.toLowerCase() === ADMIN_USER) {
        throw new Error('This username is reserved.');
    }

    const userExists = users.some(u => u.name.toLowerCase() === userData.name.toLowerCase());
    if (userExists) {
      throw new Error('A user with this name already exists.');
    }
    
    const newUser: User = { ...userData, role: 'user' };
    const updatedUsers = [...users, newUser];
    setStoredUsers(updatedUsers);
    
    // Automatically log in the new user for the current session
    setUser(newUser);
    sessionStorage.setItem('krushiSetuUser', JSON.stringify(newUser));
    return newUser;
  }

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('krushiSetuUser');
    localStorage.removeItem('krushiSetuUser');
  };

  const updateUser = async ({ name, contact }: { name: string; contact: string }): Promise<User> => {
    if (!user) {
        throw new Error("No user is currently logged in.");
    }
    
    const users = getStoredUsers();
    
    // Check if the new name is already taken by another user
    const otherUserWithSameName = users.find(u => u.name.toLowerCase() === name.toLowerCase() && u.name.toLowerCase() !== user.name.toLowerCase());
    if (otherUserWithSameName) {
        throw new Error("This name is already in use by another account.");
    }

    const updatedUsers = users.map(u => {
        // Find the user by their old name to update them
        if (u.name.toLowerCase() === user.name.toLowerCase()) {
            return { ...u, name, contact };
        }
        return u;
    });
    
    setStoredUsers(updatedUsers);
    
    const updatedUser = { ...user, name, contact };
    setUser(updatedUser);
    
    // Update the correct storage to maintain session persistence choice
    if (localStorage.getItem('krushiSetuUser')) {
        localStorage.setItem('krushiSetuUser', JSON.stringify(updatedUser));
    } else {
        sessionStorage.setItem('krushiSetuUser', JSON.stringify(updatedUser));
    }
    
    return updatedUser;
  };

  return (
    <UserContext.Provider value={{ user, login, signup, logout, updateUser }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};