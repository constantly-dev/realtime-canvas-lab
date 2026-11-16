import { createRoot } from "react-dom/client";
import { Board } from "./components/Board";

document.body.style.margin = "0";
createRoot(document.getElementById("root")!).render(<Board />);
