import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { BoardList } from "./pages/BoardList";
import { BoardView } from "./pages/BoardView";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<BoardList />} />
        <Route path="/board/:id" element={<BoardView />} />
      </Routes>
    </BrowserRouter>
  );
}