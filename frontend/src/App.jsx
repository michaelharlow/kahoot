import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Host from './pages/Host';
import Join from './pages/Join';
import Client from './pages/Client';

function App() {
  return (
    <Router>
        <Routes>
          <Route path="/" element={<Join />} />
          <Route path="/home" element={<Home />} />
          <Route path="/host" element={<Host />} />
          <Route path="/client/:code" element={<Client />} />
        </Routes>
    </Router>
  );
}

export default App;
