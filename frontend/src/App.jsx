import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <h1 className="flex justify-center items-center font-bold text-blue-500 text-3xl">Hello World!</h1>
    </>
  )
}

export default App
