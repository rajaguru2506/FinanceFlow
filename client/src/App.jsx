
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./Dashboard.jsx";

function App() {
  const token = localStorage.getItem("token");
  console.log("TOKEN IN APP:", token);

  return (
    <Routes>
      <Route
        path="/login"
        element={token ? <Navigate to="/" /> : <Login />}
      />

      <Route
        path="/register"
        element={token ? <Navigate to="/" /> : <Register />}
      />

      <Route
        path="/"
        element={token ? <Dashboard /> : <Navigate to="/login" />}
      />
    </Routes>
  );
}

export default App;
