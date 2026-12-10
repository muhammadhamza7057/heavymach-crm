import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

interface SearchContextValue {
  query: string
  setQuery: (q: string) => void
  clearQuery: () => void
  sheetOpen: boolean
  setSheetOpen: (open: boolean) => void
}

const SearchContext = createContext<SearchContextValue | null>(null)

export function SearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const location = useLocation()

  // Clear search when switching between top-level sections
  useEffect(() => {
    setQuery('')
    setSheetOpen(false)
  }, [location.pathname])

  return (
    <SearchContext.Provider
      value={{
        query,
        setQuery,
        clearQuery: () => setQuery(''),
        sheetOpen,
        setSheetOpen,
      }}
    >
      {children}
    </SearchContext.Provider>
  )
}

export function useSearch(): SearchContextValue {
  const ctx = useContext(SearchContext)
  if (!ctx) throw new Error('useSearch must be used inside SearchProvider')
  return ctx
}
