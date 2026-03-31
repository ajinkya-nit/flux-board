import {create} from 'zustand'

export const useBoardStore = create((set) => ({
    boards: [],
    isLoading: false,
    setBoards: (newBoards) => set({ boards: newBoards }),
    setLoading: (loadingStatus) => set({ isLoading: loadingStatus }),
}))


//*Think of Zustand as a cloud variable that floats above your entire React app. 
//*Any component can pull boards down to display them, and any component can call setBoards
// * to update them. When setBoards is called, React automatically re-renders any component that is currently looking at the boards variable.