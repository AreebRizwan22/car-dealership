import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** { user, isAdmin, canEdit, signIn, signOut, setUser } */
export const useAuth = () => useContext(AuthContext)
